import { inspectDatabase } from "../../src/features/database/inspector";
import { describe, it, expect, afterAll } from "vitest";
import { db } from "../../src/lib/db";
import {
  cancel,
  register,
} from "../../src/features/registrations/server/registration.service";
import {
  createEvent,
  getEvent,
} from "../../src/features/events/server/event.service";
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

describe("PostgreSQL queue", () => {
  it("serializes 20 contenders for one seat and returns consistent positions", async () => {
    const id = await setup();
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => join(id, "A" + i)),
    );
    const positions = results.map((r) => r.position);
    expect(positions.sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, i) => i),
    );
    const first = await getEvent(id, null);
    expect(first.total).toBe(20);
    expect(first.guests).toHaveLength(13);
    const second = await getEvent(id, null, { waitlist: "2" });
    expect(second.guests.slice(1).map((g) => g.position)).toEqual([
      13, 14, 15, 16, 17, 18, 19,
    ]);
  });
  it("closes gaps, promotes FIFO and places rejoining attendees last", async () => {
    const id = await setup();
    const [a, b, c, d] = ["A", "B", "C", "D"];
    const first = await join(id, a);
    await join(id, b);
    const third = await join(id, c);
    await join(id, d);
    const after = await cancel(id, third.registrationId, c.padEnd(64, "0"));
    expect(after.promoted).toBeNull();
    expect((await getEvent(id, null)).guests.map((g) => g.position)).toEqual([
      0, 1, 2,
    ]);
    await cancel(id, first.registrationId, a.padEnd(64, "0"));
    await join(id, a);
    const event = await getEvent(id, null);
    expect(event.guests.map((g) => [g.name, g.position])).toEqual([
      ["B", 0],
      ["D", 1],
      ["A", 2],
    ]);
  });
  it("rejects duplicate signups per event even under contention", async () => {
    const id = await setup();
    const results = await Promise.allSettled([
      join(id, "Pat"),
      join(id, "pat"),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")?.reason.status).toBe(
      409,
    );
    await join(await setup(), "Pat");
  });
  it("scopes cancellation to the event and session and omits private fields", async () => {
    const id = await setup();
    const { registrationId } = await join(id, "A");
    await expect(cancel(id, registrationId, "B")).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      cancel(await setup(), registrationId, "A".padEnd(64, "0")),
    ).rejects.toMatchObject({ status: 404 });
    expect((await getEvent(id, null)).guests).toEqual([
      { name: "A", mine: false, id: registrationId, position: 0 },
    ]);
  });
  it("closes both writes at start time", async () => {
    const id = await setup();
    const first = await join(id, "A");
    await db.event.update({ where: { id }, data: { startsAt: new Date(0) } });
    await expect(join(id, "B")).rejects.toMatchObject({ status: 409 });
    await expect(
      cancel(id, first.registrationId, "A".padEnd(64, "0")),
    ).rejects.toMatchObject({ status: 409 });
  });
});

it("reports the actual promotion once and rejects a second cancellation", async () => {
  const id = await setup();
  const a = await join(id, "A");
  const b = await join(id, "B");
  const remove = () => cancel(id, a.registrationId, "A".padEnd(64, "0"));
  expect((await remove()).promoted).toEqual({
    id: b.registrationId,
    name: "B",
  });
  await expect(remove()).rejects.toMatchObject({ status: 404 });
});
it("keeps the oldest waiter ahead of a simultaneous signup", async () => {
  const id = await setup();
  const a = await join(id, "A");
  await join(id, "B");
  await Promise.all([
    join(id, "C"),
    cancel(id, a.registrationId, "A".padEnd(64, "0")),
  ]);
  expect(
    (await getEvent(id, null)).guests.map((g) => [g.name, g.position]),
  ).toEqual([
    ["B", 0],
    ["C", 1],
  ]);
});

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

it("keeps personal registrations accessible beyond the public page and recalculates after deletion", async () => {
  const id = await setup();
  const owner = "a".repeat(64);
  const first = await join(id, "First");
  for (let i = 0; i < 12; i++) await join(id, "Guest" + i);
  for (let i = 0; i < 5; i++) await register(id, owner, guest("Me" + i));
  const view = await getEvent(id, owner);
  expect(view.personalTotal).toBe(5);
  expect(view.guests.some((row) => row.mine)).toBe(false);
  expect(view.personal.map((row) => row.position)).toEqual([13, 14, 15, 16]);
  await cancel(id, first.registrationId, "First".padEnd(64, "0"));
  const next = await getEvent(id, owner, { personal: "2", waitlist: "2" });
  expect(next.personal[0].position).toBe(16);
  expect(next.guests.at(-1)).toEqual(next.personal[0]);
  expect(JSON.stringify(next)).not.toContain(owner);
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

it("prefetch isolates two browser sessions and never serializes private fields", async () => {
  const { prefetchEvent } = await import("@/features/events/server/prefetch");
  const id = await setup();
  const owner = "e".repeat(64);
  await register(id, owner, guest("Jane"));
  const [mine, other] = await Promise.all([
    prefetchEvent(id, owner),
    prefetchEvent(id, null),
  ]);
  expect(mine.queries[0].state.data).toMatchObject({
    personalTotal: 1,
    guests: [{ mine: true }],
  });
  expect(other.queries[0].state.data).toMatchObject({
    personalTotal: 0,
    guests: [{ mine: false }],
  });
  expect(JSON.stringify(mine)).not.toContain(owner);
  expect(JSON.stringify(mine)).not.toContain("@example.org");
  await expect(prefetchEvent(2147483647, null)).rejects.toMatchObject({
    code: "EVENT_NOT_FOUND",
  });
});
