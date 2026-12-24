import { useInfiniteQuery } from "@tanstack/react-query";
import { readDirectory } from "@/services/events";
import { directoryOptions } from "./event.queries";
import type { DirectoryFilter } from "./paging";
import { REFRESH_MS } from "@/constants/events";

export function useDirectory(filter: DirectoryFilter) {
  return useInfiniteQuery({
    ...directoryOptions(filter),
    queryFn: ({ queryKey, pageParam, signal }) =>
      readDirectory(queryKey[1], pageParam, signal),
    placeholderData: (previous, previousQuery) => {
      const prior = previousQuery?.queryKey[1];
      // Only retain the old cards while refining a title in the same period.
      return prior?.period === filter.period && prior.q !== filter.q
        ? previous
        : undefined;
    },
    staleTime: REFRESH_MS.directory,
    refetchOnWindowFocus: true,
  });
}
