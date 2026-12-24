import { inspectDatabase } from "@/features/database/inspector";
import { it, expect, afterAll } from "vitest";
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
  const snapshot = await inspectDatabase(id, 2);
  expect(snapshot.tables).toContainEqual({
    tableName: "Registration",
    columnName: "eventId",
    type: "integer",
  });
  expect(snapshot.total).toBe(21);
  expect(snapshot.rows).toHaveLength(1);
  expect(snapshot.rows[0]).toMatchObject({ eventId: id, position: 20 });
  expect(Object.keys(snapshot.rows[0]).sort()).toEqual([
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
  expect(view.events.length).toBeLessThanOrEqual(20);
  const first = await inspectDatabase(undefined, 1, 1);
  expect(first.events).toHaveLength(20);
  expect(first.events.some((row) => row.id === id)).toBe(false);
});
