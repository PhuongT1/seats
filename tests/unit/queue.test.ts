import { describe, it, expect } from "vitest";
import { eventSchema } from "../../src/features/events/event.schema";
import { registrationSchema } from "../../src/features/registrations/registration.schema";
import { waitlistPosition } from "../../src/features/registrations/domain/queue";
const event = {
  title: "Studio",
  capacity: 1,
  startsAt: new Date(Date.now() + 86400000).toISOString(),
};
const guest = (name: string) => ({ name, email: name + "@example.org" });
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

it("numbers the first waiting guest immediately after the last seat", () => {
  expect([0, 1, 2, 3].map((i) => waitlistPosition(i, 2))).toEqual([0, 0, 1, 2]);
});
