"use client";
import { useQueryClient } from "@tanstack/react-query";
import { directoryOptions } from "./event.queries";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { DEFAULT_FILTER } from "@/constants/events";
import { writeParams } from "@/lib/url-state";
import { directoryView } from "./view-params";
import type { DirectoryFilter } from "./paging";
import { rememberDirectory, restoreDirectory } from "./directory-return";
import { useDirectory } from "./use-directory";

export function useDirectoryView() {
  const { filter, depth } = directoryView(useSearchParams());
  const client = useQueryClient();
  const leaving = useRef(false);
  const restored = useRef(false);
  useEffect(() => {
    leaving.current = false;
    return () => {
      leaving.current = true;
    };
  }, []);
  function openEvent(id: number) {
    leaving.current = true;
    // Abort the active page read before Next starts resolving the detail route.
    void client.cancelQueries({
      queryKey: directoryOptions(filter).queryKey,
      exact: true,
    });
    rememberDirectory(id);
  }
  const query = useDirectory(filter);
  const { data, isFetching, isError, hasNextPage, fetchNextPage } = query;
  const loaded = data?.pages.length ?? 0;
  const pages = data?.pages.slice(0, depth) ?? [];
  useEffect(() => {
    if (!leaving.current && loaded >= depth && restoreDirectory())
      restored.current = true;
  }, [loaded, depth]);
  function update(patch: Partial<DirectoryFilter>) {
    const next = { ...filter, ...patch };
    if (
      next.q === filter.q &&
      next.days === filter.days &&
      next.period === filter.period &&
      next.sort === filter.sort
    )
      return;
    writeParams(
      {
        q: next.q,
        days: next.days,
        period: next.period === DEFAULT_FILTER.period ? null : next.period,
        sort: next.sort === DEFAULT_FILTER.sort ? null : next.sort,
        page: null,
      },
      "push",
    );
  }
  // A cold return may have lost the query cache, or SSR may have stopped at its budget.
  useEffect(() => {
    if (leaving.current || !loaded || loaded >= depth || isFetching || isError)
      return;
    if (hasNextPage) void fetchNextPage({ cancelRefetch: false });
    else writeParams({ page: loaded > 1 ? loaded : null });
  }, [depth, loaded, isFetching, isError, hasNextPage, fetchNextPage]);
  const more = useCallback(async () => {
    if (leaving.current) return;
    const source = location.href;
    if (loaded <= depth) {
      const result = await fetchNextPage({ cancelRefetch: false });
      if (result.isError || !result.data || result.data.pages.length <= depth)
        return;
    }
    if (!leaving.current && location.href === source)
      writeParams({ page: depth + 1 });
  }, [loaded, depth, fetchNextPage]);
  return {
    filter,
    openEvent,
    restored,
    update,
    query,
    pages,
    more,
    hasMore: loaded > depth || hasNextPage,
  };
}
