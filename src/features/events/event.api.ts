import { z } from "zod";
import { request } from "@/lib/http/client";
import type { EventView } from "./event.types";
import type { eventSchema } from "./event.schema";

const eventView: z.ZodType<EventView> = z.object({
  id: z.int().positive(),
  title: z.string(),
  startsAt: z.iso.datetime(),
  capacity: z.int().positive(),
  cover: z.int().nonnegative(),
  guests: z.array(
    z.object({
      id: z.int().positive(),
      name: z.string(),
      position: z.int().nonnegative(),
      mine: z.boolean(),
    }),
  ),
});
export const eventPath = (id: number) => "/events/" + id;
export function createEvent(input: z.input<typeof eventSchema>) {
  return request({
    method: "POST",
    path: "/events",
    expected: "EVENT_CREATED",
    schema: z.object({ id: z.int().positive() }),
    data: input,
  });
}
export function readEvent(id: number, signal?: AbortSignal) {
  return request({
    method: "GET",
    path: eventPath(id),
    expected: "EVENT_FOUND",
    schema: eventView,
    signal,
  });
}
