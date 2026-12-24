import { pageWindow } from "@/lib/page-window";
import { expect, it } from "vitest";
import { directorySchema, rosterSchema } from "@/features/events/paging";
import { eventFormSchema } from "@/features/events/event.schema";
import { eventSchema } from "@/features/events/event.schema";
const event = {
  title: "Studio",
  capacity: 1,
  startsAt: new Date(Date.now() + 86400000).toISOString(),
};
it("rejects impossible capacities and past starts", () => {
  for (const invalid of [
    { capacity: 0 },
    { capacity: 1.5 },
    { capacity: 10001 },
    { startsAt: new Date(0).toISOString() },
  ])
    expect(eventSchema.safeParse({ ...event, ...invalid }).success).toBe(false);
});
it("limits page parameters and clamps a page after a cancellation", () => {
  expect(pageWindow(0, 5, 12).skip).toBe(0);
  expect(pageWindow(13, 2, 12).skip).toBe(12);
  expect(pageWindow(12, 2, 12).skip).toBe(0);
  for (const value of ["0", "-1", "2.5", "1e5", "2147483648"]) {
    expect(directorySchema.safeParse({ page: value }).success).toBe(false);
    expect(
      rosterSchema.safeParse({ tab: "waitlist", page: value }).success,
    ).toBe(false);
  }
  expect(directorySchema.parse({})).toMatchObject({ page: 1, limit: 4 });
  for (const tab of ["attendees", "waitlist", "personal"])
    expect(rosterSchema.parse({ tab })).toEqual({ tab, page: 1, limit: 4 });
  expect(directorySchema.safeParse({ limit: "51" }).success).toBe(false);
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
