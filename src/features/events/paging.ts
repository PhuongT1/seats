import { PAGE_SIZE, PAGINATION } from "@/constants/pagination";
import { PERIOD, SORT, ROSTER_TAB, DEFAULT_FILTER } from "@/constants/events";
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
const rosterTab = z.enum(ROSTER_TAB);
function rosterLimit(tab: z.output<typeof rosterTab>) {
  return tab === ROSTER_TAB.PERSONAL ? PAGE_SIZE.personal : PAGE_SIZE.roster;
}
export const rosterSchema = z
  .strictObject({
    tab: rosterTab.default(ROSTER_TAB.ATTENDEES),
    page,
    limit: pageLimit.optional(),
  })
  .transform(({ tab, page, limit }) => ({
    tab,
    page,
    limit: limit ?? rosterLimit(tab),
  }));
export type RosterQuery = z.output<typeof rosterSchema>;
export type RosterPages = Record<RosterQuery["tab"], number>;
export function rosterParams(
  tab: RosterQuery["tab"],
  page: number,
): RosterQuery {
  return {
    tab,
    page,
    limit: rosterLimit(tab),
  };
}
export function pageStart(count: number, page: number, size: number) {
  return Math.max(0, Math.min(Math.ceil(count / size), page) - 1) * size;
}
