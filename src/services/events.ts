import { eventPath, EVENTS_PATH } from "@/features/events/event.constants";
import { SUCCESS, METHOD } from "@/lib/http/contract";
import { z } from "zod";
import { request } from "@/lib/http/client";
import type { EventView, DirectoryPage } from "@/features/events/event.types";
import type { eventSchema } from "@/features/events/event.schema";
import type { DirectoryFilter, RosterPages } from "@/features/events/paging";
const positive = z.int().positive();
const count = z.int().nonnegative();
const summary = z.object({
  id: positive,
  title: z.string(),
  startsAt: z.iso.datetime(),
  capacity: positive,
  cover: count,
  total: count,
});
const guest = z.object({
  id: positive,
  name: z.string(),
  position: count,
  mine: z.boolean(),
});
const eventView: z.ZodType<EventView> = summary.extend({
  guests: guest.array(),
  personal: guest.array(),
  personalTotal: count,
  pages: z.object({
    attendees: positive,
    waitlist: positive,
    personal: positive,
  }),
});
export function createEvent(input: z.input<typeof eventSchema>) {
  return request({
    method: METHOD.POST,
    path: EVENTS_PATH,
    expected: SUCCESS.EVENT_CREATED,
    schema: z.object({ id: positive }),
    data: input,
  });
}
export function readDirectory(
  filter: DirectoryFilter,
  cursor: number | null,
  signal: AbortSignal,
) {
  const params = new URLSearchParams(filter);
  if (cursor) params.set("cursor", String(cursor));
  return request<DirectoryPage>({
    method: METHOD.GET,
    path: EVENTS_PATH + "?" + params,
    expected: SUCCESS.EVENTS_LISTED,
    schema: z.object({
      items: summary.array(),
      nextCursor: positive.nullable(),
    }),
    signal,
  });
}
export function readEvent(id: number, pages: RosterPages, signal: AbortSignal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(pages))
    if (value > 1) params.set(key, String(value));
  return request({
    method: METHOD.GET,
    path: eventPath(id) + (params.size ? "?" + params : ""),
    expected: SUCCESS.EVENT_FOUND,
    schema: eventView,
    signal,
  });
}
