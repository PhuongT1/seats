import { ORDER } from "@/constants/sorting";
import { PAGINATION } from "@/constants/pagination";
import {
  PERIOD,
  DIRECTORY_SORT,
  ARCHIVE_SORT,
  EVENT_SORT_BY,
  ROSTER_TAB,
  DEFAULT_FILTER,
} from "@/constants/events";
import { z } from "zod";
import { pagingFields } from "@/lib/http/pagination";

export const directorySchema = z
  .strictObject({
    period: z.enum(PERIOD).default(DEFAULT_FILTER.period),
    sortBy: z.enum(EVENT_SORT_BY).optional(),
    order: z.enum(ORDER).default(ORDER.DESC),
    ...pagingFields,
  })
  .transform(({ period, sortBy, ...rest }) => ({
    period,
    sortBy:
      sortBy ??
      (period === PERIOD.PAST ? EVENT_SORT_BY.START : EVENT_SORT_BY.ID),
    ...rest,
  }));

export type DirectoryFilter = {
  period: (typeof PERIOD)[keyof typeof PERIOD];
  sort: keyof typeof DIRECTORY_SORT;
};
export type DirectoryParams = Pick<
  z.output<typeof directorySchema>,
  "period" | "sortBy" | "order"
>;
export function directoryParams({
  period,
  sort,
}: DirectoryFilter): DirectoryParams {
  return {
    period,
    ...(period === PERIOD.PAST ? ARCHIVE_SORT : DIRECTORY_SORT[sort]),
  };
}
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
