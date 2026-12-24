import {
  DEFAULT_FILTER,
  PERIOD,
  SORT,
  DATE_RANGE,
  ROSTER_TAB,
  EVENT_LIMITS,
} from "@/constants/events";
import { pageNumber, type ParamsReader } from "@/lib/url-state";
import { rosterName, type DirectoryFilter } from "./paging";
export function directoryView(params: ParamsReader) {
  const q = params.get("q")?.trim();
  const days = Object.values(DATE_RANGE).find(
    (value) => value === params.get("days"),
  );
  const filter: DirectoryFilter = {
    period:
      params.get("period") === PERIOD.PAST ? PERIOD.PAST : PERIOD.UPCOMING,
    sort: params.get("sort") === SORT.SOONEST ? SORT.SOONEST : SORT.NEWEST,
    q: q && q.length <= EVENT_LIMITS.title && !q.includes("\0") ? q : undefined,
    days,
  };
  return { filter, depth: pageNumber(params.get("page")) };
}
export function directoryPatch(filter: DirectoryFilter, depth = 1) {
  return {
    q: filter.q,
    days: filter.days,
    period: filter.period === DEFAULT_FILTER.period ? null : filter.period,
    sort: filter.sort === DEFAULT_FILTER.sort ? null : filter.sort,
    page: depth === 1 ? null : depth,
  };
}
export function rosterView(params: ParamsReader) {
  const waiting = params.get("tab") === ROSTER_TAB.WAITLIST;
  const tab = waiting ? ROSTER_TAB.WAITLIST : ROSTER_TAB.ATTENDEES;
  const page = pageNumber(params.get("page"));
  const other = pageNumber(params.get("otherPage"));
  return {
    q: rosterName.safeParse(params.get("q")).data,
    waiting,
    tab,
    pages: {
      attendees: waiting ? other : page,
      waitlist: waiting ? page : other,
      personal: pageNumber(params.get("personalPage")),
    },
  };
}
