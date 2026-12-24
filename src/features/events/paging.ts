import { PAGE_SIZE, PAGINATION } from "@/constants/pagination";
import { PERIOD, SORT, DEFAULT_FILTER } from "@/constants/events";
import { z } from "zod";
import { pageNumber, pageLimit } from "@/lib/http/pagination";
const page = pageNumber.default(PAGINATION.first);
export const directorySchema = z.strictObject({
  period: z.enum(PERIOD).default(DEFAULT_FILTER.period),
  sort: z.enum(SORT).default(DEFAULT_FILTER.sort),
  page,
  limit: pageLimit.default(PAGE_SIZE.directory),
});
export type DirectoryFilter = Pick<
  z.output<typeof directorySchema>,
  "period" | "sort"
>;
export const rosterSchema = z
  .strictObject({
    page,
    limit: pageLimit.default(PAGE_SIZE.roster),
    attendees: pageNumber.optional(),
    waitlist: pageNumber.optional(),
    personal: page,
    personalLimit: pageLimit.default(PAGE_SIZE.personal),
  })
  .transform(({ page, attendees, waitlist, ...rest }) => ({
    ...rest,
    attendees: attendees ?? page,
    waitlist: waitlist ?? page,
  }));
export type RosterQuery = z.output<typeof rosterSchema>;
export type RosterPages = Pick<
  RosterQuery,
  "attendees" | "waitlist" | "personal"
>;
export function pageStart(count: number, page: number, size: number) {
  return Math.max(0, Math.min(Math.ceil(count / size), page) - 1) * size;
}
