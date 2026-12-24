import { COVERS, EVENT_LIMITS } from "./event.constants";
import { z } from "zod";
export const eventSchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(1, "Enter an event title")
    .max(EVENT_LIMITS.title),
  startsAt: z.iso
    .datetime()
    .refine((value) => Date.parse(value) > Date.now(), "Choose a future time"),
  capacity: z.number().int().min(1).max(EVENT_LIMITS.capacity),
  cover: z
    .number()
    .int()
    .min(0)
    .max(COVERS.length - 1)
    .default(0),
});
