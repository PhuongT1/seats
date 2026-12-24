import {
  directoryParams,
  type DirectoryParams,
  type DirectoryFilter,
  type RosterQuery,
} from "./paging";
import type { DirectoryPage } from "./event.types";

import { PAGINATION } from "@/constants/pagination";
const directoryRoot = ["directory"] as const;
const rosterRoot = (id: number) => ["roster", id] as const;
export const eventKeys = {
  directoryRoot,
  directory: (filter: DirectoryParams) =>
    [...directoryRoot, filter, PAGINATION.limit] as const,
  rosterRoot,
  roster: (id: number, params: RosterQuery) =>
    [...rosterRoot(id), params] as const,
  create: ["events", "create"] as const,
  registrations: (id: number) => ["registrations", id] as const,
};
export function directoryOptions(input: DirectoryFilter) {
  const filter = directoryParams(input);
  return {
    queryKey: eventKeys.directory(filter),
    initialPageParam: Number(PAGINATION.first),
    getNextPageParam: (last: DirectoryPage) => last.pagination.nextPage,
  };
}
