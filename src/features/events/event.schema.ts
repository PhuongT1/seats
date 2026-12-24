import { z } from "zod";
export const eventSchema = z.strictObject({
  title: z.string().trim().min(1, "Enter an event title").max(90),
  startsAt: z.iso
    .datetime()
    .refine((value) => Date.parse(value) > Date.now(), "Choose a future time"),
  capacity: z.number().int().min(1).max(10000),
  cover: z.number().int().min(0).max(5).default(0),
});
