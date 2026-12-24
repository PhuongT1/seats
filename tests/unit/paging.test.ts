import { expect, it } from "vitest";
import {
  pageStart,
  directorySchema,
  rosterSchema,
} from "@/features/events/paging";
import { eventFormSchema } from "@/features/events/event.schema";
import { registrationSchema } from "@/features/registrations/registration.schema";

it("limits page parameters and clamps a page after a cancellation", () => {
  expect(pageStart(0, 5, 12)).toBe(0);
  expect(pageStart(13, 2, 12)).toBe(12);
  expect(pageStart(12, 2, 12)).toBe(0);
  for (const value of ["0", "-1", "2.5", "1e5", "2147483648"]) {
    expect(directorySchema.safeParse({ cursor: value }).success).toBe(false);
    expect(rosterSchema.safeParse({ waitlist: value }).success).toBe(false);
  }
  expect(directorySchema.safeParse({ limit: 10000 }).success).toBe(false);
});
it("normalizes local input and blocks unusable titles, dates and fractional seats", () => {
  const values = {
    title: "  Cà phê  ",
    capacity: 1,
    startsAt: "2099-01-02T12:00",
  };
  expect(eventFormSchema.parse(values)).toEqual({
    ...values,
    title: "Cà phê",
    startsAt: new Date(values.startsAt).toISOString(),
  });
  for (const change of [
    { title: "  " },
    { capacity: 1.5 },
    { startsAt: "" },
    { startsAt: "2099-02-30T10:00" },
  ]) {
    expect(eventFormSchema.safeParse({ ...values, ...change }).success).toBe(
      false,
    );
  }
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
