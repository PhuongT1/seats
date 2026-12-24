import { describe, it, expect, afterAll } from "vitest";
import { db } from "@/lib/db";
import {
  cancel,
  register,
} from "@/features/registrations/server/registration.service";
import { createEvent, getEvent } from "@/features/events/server/event.service";
const event = {
  title: "Studio",
  capacity: 1,
  startsAt: new Date(Date.now() + 86400000).toISOString(),
};
const guest = (name: string) => ({ name, email: name + "@example.org" });
const setup = async () => (await createEvent(event)).id;
const join = (id: number, name: string) =>
  register(id, name.padEnd(64, "0"), guest(name));
async function bothLists(id: number) {
  const confirmed = await getEvent(id, null);
  const queue = await getEvent(id, null, { tab: "waitlist" });
  return [...confirmed.guests, ...queue.guests];
}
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
    expect(first.guests).toHaveLength(1);
    expect((await getEvent(id, null, { tab: "waitlist" })).guests).toHaveLength(
      4,
    );
    const second = await getEvent(id, null, { tab: "waitlist", page: "2" });
    expect(second.guests.map((g) => g.position)).toEqual([5, 6, 7, 8]);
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
    expect((await bothLists(id)).map((g) => g.position)).toEqual([0, 1, 2]);
    await cancel(id, first.registrationId, a.padEnd(64, "0"));
    await join(id, a);
    const guests = await bothLists(id);
    expect(guests.map((g) => [g.name, g.position])).toEqual([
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
  expect((await bothLists(id)).map((g) => [g.name, g.position])).toEqual([
    ["B", 0],
    ["C", 1],
  ]);
});

it("keeps personal registrations accessible beyond the public page and recalculates after deletion", async () => {
  const id = await setup();
  const owner = "a".repeat(64);
  const first = await join(id, "First");
  for (let i = 0; i < 12; i++) await join(id, "Guest" + i);
  for (let i = 0; i < 5; i++) await register(id, owner, guest("Me" + i));
  const view = await getEvent(id, owner);
  const own = await getEvent(id, owner, { tab: "personal" });
  expect(own.pagination.total).toBe(5);
  expect(view.guests.some((row) => row.mine)).toBe(false);
  expect(own.guests.map((row) => row.position)).toEqual([13, 14, 15, 16]);
  await cancel(id, first.registrationId, "First".padEnd(64, "0"));
  const next = await getEvent(id, owner, { tab: "personal", page: "2" });
  expect(next.guests[0].position).toBe(16);
  expect(
    (await getEvent(id, owner, { tab: "waitlist", page: "4" })).guests.at(-1),
  ).toEqual(next.guests[0]);
  expect(JSON.stringify(next)).not.toContain(owner);
});

it("filters inside the ranked roster without moving people or disclosing email", async () => {
  const id = await setup();
  for (const name of ["Alex", "Ben", "Alan", "Ali"]) await join(id, name);
  const result = await getEvent(id, null, {
    tab: "waitlist",
    q: " AL ",
    page: "9",
    limit: "1",
  });
  expect(result).toMatchObject({
    total: 4,
    pagination: { total: 2, page: 2, totalPages: 2 },
    guests: [{ name: "Ali", position: 3 }],
  });
  expect(result.guests[0]).not.toHaveProperty("ownerHash");
  for (const q of ["%", "_", "example.org", "Alan"]) {
    expect((await getEvent(id, null, { q })).guests).toEqual([]);
  }
  for (const q of [" ", "x".repeat(61)])
    await expect(getEvent(id, null, { q })).rejects.toThrow();
  await expect(
    getEvent(id, null, { tab: "personal", q: "Ben" }),
  ).rejects.toThrow();
});
