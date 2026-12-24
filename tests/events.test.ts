import { describe, it, expect, afterAll } from "vitest";
import { db } from "../src/lib/db";
import { cancel, createEvent, getEvent, register } from "../src/lib/events";
import { eventSchema, registrationSchema } from "../src/lib/schemas";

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

describe("request rules", () => {
  it("rejects impossible capacities and past starts", () => {
    for (const invalid of [
      { capacity: 0 },
      { capacity: 1.5 },
      { capacity: 10001 },
      { startsAt: new Date(0).toISOString() },
    ])
      expect(eventSchema.safeParse({ ...event, ...invalid }).success).toBe(
        false,
      );
  });
  it("normalizes email and rejects identity overrides", () => {
    expect(registrationSchema.parse(guest("Anna")).email).toBe(
      "anna@example.org",
    );
    expect(
      registrationSchema.safeParse({ ...guest("Anna"), ownerHash: "fake" })
        .success,
    ).toBe(false);
  });
});
describe("PostgreSQL queue", () => {
  it("serializes 20 contenders for one seat and returns consistent positions", async () => {
    const id = await setup();
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => join(id, "A" + i)),
    );
    const positions = results.map(
      ({ event, registrationId }) =>
        event.guests.find((g) => g.id === registrationId)!.position,
    );
    expect(positions.sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, i) => i),
    );
    expect((await getEvent(id, null)).guests).toHaveLength(20);
  });
  it("closes gaps, promotes FIFO and places rejoining attendees last", async () => {
    const id = await setup();
    const [a, b, c, d] = ["A", "B", "C", "D"];
    const first = await join(id, a);
    await join(id, b);
    const third = await join(id, c);
    await join(id, d);
    const after = await cancel(id, third.registrationId!, c.padEnd(64, "0"));
    expect(after.event.guests.map((g) => g.position)).toEqual([0, 1, 2]);
    await cancel(id, first.registrationId!, a.padEnd(64, "0"));
    const { event } = await join(id, a);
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
    await expect(cancel(id, registrationId!, "B")).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      cancel(await setup(), registrationId!, "A".padEnd(64, "0")),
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
      cancel(id, first.registrationId!, "A".padEnd(64, "0")),
    ).rejects.toMatchObject({ status: 409 });
  });
});
