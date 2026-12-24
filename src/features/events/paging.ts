import { PAGINATION } from "@/constants/pagination";
import { PERIOD, SORT, ROSTER_TAB, DEFAULT_FILTER } from "@/constants/events";
import { z } from "zod";
import { pagingFields } from "@/lib/http/pagination";

export const directorySchema = z.strictObject({
  period: z.enum(PERIOD).default(DEFAULT_FILTER.period),
  sort: z.enum(SORT).default(DEFAULT_FILTER.sort),
  ...pagingFields,
});
export type DirectoryFilter = Pick<
  z.output<typeof directorySchema>,
  "period" | "sort"
>;
export const rosterSchema = z.strictObject({
  tab: z.enum(ROSTER_TAB).default(ROSTER_TAB.ATTENDEES),
  ...pagingFields,
});
export type RosterQuery = z.output<typeof rosterSchema>;
export type RosterPages = Record<RosterQuery["tab"], number>;
export function rosterParams(
  tab: RosterQuery["tab"],
  page: number,
): RosterQuery {
  return {
    tab,
    page,
    limit: PAGINATION.limit,
  };
}
