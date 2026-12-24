import { COVERS, EVENT_LIMITS } from "@/constants/events";
import { z } from "zod";
export const eventSchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(1, "Enter an event title")
    .regex(/^[^\p{Cc}]+$/u, "Use a single line of text.")
    .max(EVENT_LIMITS.title),
  startsAt: z.iso
    .datetime()
    .refine((value) => Date.parse(value) > Date.now(), "Choose a future time"),
  capacity: z
    .number({ error: "Enter a seat capacity." })
    .int("Use a whole number.")
    .min(1, "Enter at least one seat.")
    .max(EVENT_LIMITS.capacity, "Enter up to 10,000 seats."),
  cover: z
    .number()
    .int()
    .min(0)
    .max(COVERS.length - 1)
    .default(0),
});

const localStart = z
  .string()
  .transform((value, ctx) => {
    const date = new Date(value);
    if (!value || !Number.isFinite(date.getTime())) {
      ctx.addIssue({ code: "custom", message: "Choose a date and time." });
      return z.NEVER;
    }
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    if (local.toISOString().slice(0, 16) !== value.slice(0, 16)) {
      ctx.addIssue({ code: "custom", message: "Choose a valid local time." });
      return z.NEVER;
    }
    return date.toISOString();
  })
  .pipe(eventSchema.shape.startsAt);
export const eventFormSchema = eventSchema
  .pick({ title: true, capacity: true })
  .extend({ startsAt: localStart });
