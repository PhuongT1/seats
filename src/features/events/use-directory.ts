import { useInfiniteQuery } from "@tanstack/react-query";
import type { DirectoryPage } from "./event.types";
import type { DirectoryFilter } from "./paging";
import { readDirectory } from "./event.api";
import { REFRESH_MS } from "./event.constants";

export function useDirectory(filter: DirectoryFilter, initial: DirectoryPage) {
  const first = filter.period === "Upcoming" && filter.sort === "Newest";
  return useInfiniteQuery({
    queryKey: ["directory", filter],
    queryFn: ({ pageParam, signal }) =>
      readDirectory(filter, pageParam, signal),
    initialPageParam: null as number | null,
    initialData: first ? { pages: [initial], pageParams: [null] } : undefined,
    getNextPageParam: (last) => last.nextCursor,
    refetchInterval: REFRESH_MS.directory,
  });
}
