import { it, expect, afterAll } from "vitest";
import { db } from "@/lib/db";
import { register } from "@/features/registrations/server/registration.service";
import { createEvent } from "@/features/events/server/event.service";
const event = {
  title: "Studio",
  capacity: 1,
  startsAt: new Date(Date.now() + 86400000).toISOString(),
};
const setup = async () => (await createEvent(event)).id;
afterAll(() => db.$disconnect());
it("prefetch isolates two browser sessions and never serializes private fields", async () => {
  const { prefetchEvent } = await import("@/features/events/server/prefetch");
  const id = await setup();
  const owner = "e".repeat(64);
  await register(id, owner, { name: "Jane", email: "Jane@example.org" });
  const [{ state: mine }, { state: other }] = await Promise.all([
    prefetchEvent(id, owner),
    prefetchEvent(id, null),
  ]);
  expect(mine.queries[0].state.data).toMatchObject({
    tab: "attendees",
    guests: [{ mine: true }],
  });
  expect(other.queries[0].state.data).toMatchObject({
    tab: "attendees",
    guests: [{ mine: false }],
  });
  expect(mine.queries[1].state.data).toMatchObject({
    tab: "personal",
    pagination: { total: 1 },
  });
  expect(other.queries).toHaveLength(1);
  expect(JSON.stringify(mine)).not.toContain(owner);
  expect(JSON.stringify(mine)).not.toContain("@example.org");
  await expect(prefetchEvent(2147483647, null)).rejects.toMatchObject({
    code: "EVENT_NOT_FOUND",
  });
});
