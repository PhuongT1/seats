import { PAGE_SIZE } from "@/constants/pagination";
import { PATHS } from "@/constants/events";
import { SUCCESS, METHOD } from "@/constants/http";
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
    path: PATHS.events,
    expected: SUCCESS.EVENT_CREATED,
    schema: z.object({ id: positive }),
    data: input,
  });
}
export function readDirectory(
  filter: DirectoryFilter,
  page: number,
  signal: AbortSignal,
) {
  const params = new URLSearchParams(filter);
  params.set("page", String(page));
  params.set("limit", String(PAGE_SIZE.directory));
  return request<DirectoryPage>({
    method: METHOD.GET,
    path: PATHS.events + "?" + params,
    expected: SUCCESS.EVENTS_LISTED,
    schema: z.object({
      items: summary.array(),
      page: z.literal(page),
      limit: z.literal(PAGE_SIZE.directory),
      nextPage: z.literal(page + 1).nullable(),
    }),
    signal,
  });
}
export function readEvent(id: number, pages: RosterPages, signal: AbortSignal) {
  const params = new URLSearchParams({
    page: String(pages.attendees),
    limit: String(PAGE_SIZE.roster),
    waitlist: String(pages.waitlist),
    personal: String(pages.personal),
    personalLimit: String(PAGE_SIZE.personal),
  });
  return request({
    method: METHOD.GET,
    path: PATHS.event(id) + "?" + params,
    expected: SUCCESS.EVENT_FOUND,
    schema: eventView,
    signal,
  });
}
