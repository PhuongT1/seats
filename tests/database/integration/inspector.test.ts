import {
  inspectDatabase,
  inspectorTables,
} from "@/features/database/inspector";
import { GET } from "@/app/api/database/rows/route";
import { it, expect, afterAll, vi, afterEach } from "vitest";
import { db } from "@/lib/db";
import { register } from "@/features/registrations/server/registration.service";
import { createEvent } from "@/features/events/server/event.service";
const event = {
  title: "Studio",
  capacity: 1,
  startsAt: new Date(Date.now() + 86400000).toISOString(),
};
const guest = (name: string) => ({ name, email: name + "@example.org" });
const setup = async () => (await createEvent(event)).id;
const join = (id: number, name: string) =>
  register(id, name.padEnd(64, "0"), guest(name));
afterAll(() => db.$disconnect());
it("shows the correct event and private-field-free queue across inspector pages", async () => {
  const id = await setup();
  await Promise.all(
    Array.from({ length: 21 }, (_, i) => join(id, "Guest" + i)),
  );
  const snapshot = await inspectDatabase(id, 6);
  expect(new Set(snapshot.tables.map((c) => c.tableName))).toEqual(
    new Set(inspectorTables),
  );
  expect(snapshot.tables).toContainEqual({
    tableName: "Registration",
    columnName: "eventId",
    type: "integer",
  });
  if (!snapshot.details) throw new Error("Missing rows");
  expect(snapshot.details.pagination.total).toBe(21);
  expect(snapshot.details.rows).toHaveLength(1);
  expect(snapshot.details.rows[0]).toMatchObject({ eventId: id, position: 20 });
  expect(Object.keys(snapshot.details.rows[0]).sort()).toEqual([
    "createdAt",
    "eventId",
    "id",
    "name",
    "position",
  ]);
});

it("bounds the explorer event picker and resolves a direct event link", async () => {
  await db.event.createMany({
    data: Array.from({ length: 21 }, () => ({ ...event, cover: 0 })),
  });
  const id = await setup();
  const view = await inspectDatabase(id, 1);
  expect(view.selected?.id).toBe(id);
  expect(view.eventPage).toBeGreaterThan(1);
  expect(view.events.length).toBeLessThanOrEqual(4);
  const first = await inspectDatabase(undefined, 1, 1);
  expect(first.events).toHaveLength(4);
  expect(first.events.some((row) => row.id === id)).toBe(false);
});

afterEach(() => vi.unstubAllEnvs());
it("restricts explorer reads to embedded development and validates the page", async () => {
  const read = async (query: string) =>
    GET(new Request("http://localhost/api/database/rows?" + query));
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("DATABASE_MODE", "embedded");
  expect((await read("event=1&page=1")).status).toBe(404);
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("DATABASE_MODE", "external");
  expect((await read("event=1&page=1")).status).toBe(404);
  vi.stubEnv("DATABASE_MODE", "embedded");
  expect((await read("event=1&page=0")).status).toBe(400);
  const id = await setup();
  await join(id, "Morgan");
  const response = await read("event=" + id + "&page=1");
  expect((await read("event=" + id + "&limit=51")).status).toBe(400);
  expect((await read("event=" + id + "&page=1&page=2")).status).toBe(400);
  await join(id, "Drew");
  const second = await read("event=" + id + "&page=2&limit=1");
  expect(await second.json()).toMatchObject({
    data: {
      pagination: {
        page: 2,
        limit: 1,
        total: 2,
        totalPages: 2,
        nextPage: null,
      },
      rows: [{ name: "Drew", position: 1 }],
    },
  });
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body).toMatchObject({
    code: "INSPECTOR_ROWS",
    data: { pagination: { total: 1 }, rows: [{ name: "Morgan", position: 0 }] },
  });
  expect(JSON.stringify(body)).not.toMatch(/email|ownerHash|@/);
});
