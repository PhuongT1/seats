import { GUEST_LIMITS } from "@/constants/registrations";
import { ORDER } from "@/constants/sorting";
import { PAGINATION } from "@/constants/pagination";
import {
  PERIOD,
  DATE_RANGE,
  EVENT_LIMITS,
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
    q: z
      .string()
      .trim()
      .min(1)
      .max(EVENT_LIMITS.title)
      .refine((value) => !value.includes("\0"))
      .optional(),
    days: z.enum(DATE_RANGE).optional(),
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
  q?: string;
  days?: (typeof DATE_RANGE)[keyof typeof DATE_RANGE];
  period: (typeof PERIOD)[keyof typeof PERIOD];
  sort: keyof typeof DIRECTORY_SORT;
};
export type DirectoryParams = Pick<
  z.output<typeof directorySchema>,
  "period" | "sortBy" | "order" | "q" | "days"
>;
export function directoryParams({
  period,
  sort,
  q,
  days,
}: DirectoryFilter): DirectoryParams {
  return {
    period,
    ...(q ? { q } : {}),
    ...(days ? { days } : {}),
    ...(period === PERIOD.PAST ? ARCHIVE_SORT : DIRECTORY_SORT[sort]),
  };
}

export const rosterName = z
  .string()
  .trim()
  .min(1)
  .max(GUEST_LIMITS.name)
  .regex(/^[^\p{Cc}]+$/u);
export const rosterSchema = z
  .strictObject({
    q: rosterName.optional(),
    tab: z.enum(ROSTER_TAB).default(ROSTER_TAB.ATTENDEES),
    ...pagingFields,
  })
  .refine(({ tab, q }) => tab !== ROSTER_TAB.PERSONAL || !q);
export type RosterQuery = z.output<typeof rosterSchema>;
export type RosterPages = Record<RosterQuery["tab"], number>;
export function rosterParams(
  tab: RosterQuery["tab"],
  page: number,
  q?: string,
): RosterQuery {
  return {
    tab,
    ...(q && tab !== ROSTER_TAB.PERSONAL ? { q } : {}),
    page,
    limit: PAGINATION.limit,
  };
}
