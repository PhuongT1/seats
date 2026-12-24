import { expect, it } from "vitest";
import { registrationSchema } from "@/features/registrations/registration.schema";
import { waitlistPosition } from "@/features/registrations/domain/queue";
const guest = (name: string) => ({ name, email: name + "@example.org" });
it("normalizes email and rejects identity overrides", () => {
  expect(registrationSchema.parse(guest("Anna")).email).toBe(
    "anna@example.org",
  );
  expect(
    registrationSchema.safeParse({ ...guest("Anna"), ownerHash: "fake" })
      .success,
  ).toBe(false);
});

it("numbers the first waiting guest immediately after the last seat", () => {
  expect([0, 1, 2, 3].map((i) => waitlistPosition(i, 2))).toEqual([0, 0, 1, 2]);
});
it("keeps Unicode names and validates normalized email", () => {
  expect(
    registrationSchema.parse({ name: "  Đỗ  ", email: " A@Example.ORG " }),
  ).toEqual({ name: "Đỗ", email: "a@example.org" });
  expect(
    registrationSchema.safeParse({ name: " ", email: "a@example.org" }).success,
  ).toBe(false);
  expect(
    registrationSchema.safeParse({ name: "Jane", email: "bad@" }).success,
  ).toBe(false);
});
