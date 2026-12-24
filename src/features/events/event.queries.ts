import type { DirectoryFilter, RosterQuery } from "./paging";
import type { DirectoryPage } from "./event.types";
import { PERIOD, SORT } from "@/constants/events";

import { PAGINATION, PAGE_SIZE } from "@/constants/pagination";
const directoryRoot = ["directory"] as const;
const rosterRoot = (id: number) => ["roster", id] as const;
export const eventKeys = {
  directoryRoot,
  directory: (filter: DirectoryFilter) =>
    [...directoryRoot, filter, PAGE_SIZE.directory] as const,
  rosterRoot,
  roster: (id: number, params: RosterQuery) =>
    [...rosterRoot(id), params] as const,
  create: ["events", "create"] as const,
  registrations: (id: number) => ["registrations", id] as const,
};
export function directoryOptions(input: DirectoryFilter) {
  const filter =
    input.period === PERIOD.PAST ? { ...input, sort: SORT.NEWEST } : input;
  return {
    queryKey: eventKeys.directory(filter),
    initialPageParam: Number(PAGINATION.first),
    getNextPageParam: (last: DirectoryPage) => last.nextPage,
  };
}
