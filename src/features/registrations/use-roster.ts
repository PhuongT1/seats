import { useUrlParams } from "@/lib/use-url-params";
import { rosterView } from "../events/view-params";
import { writeParams } from "@/lib/url-state";
import {
  useQuery,
  useQueryClient,
  keepPreviousData,
  useIsMutating,
  queryOptions,
} from "@tanstack/react-query";
import { useState } from "react";
import { readEvent } from "@/services/events";
import { REFRESH_MS, ROSTER_TAB } from "@/constants/events";
import { eventKeys } from "../events/event.queries";
import { rosterParams, type RosterPages } from "../events/paging";
import type { EventView } from "../events/event.types";

function rosterOptions(
  id: number,
  tab: keyof RosterPages,
  page: number,
  q?: string,
) {
  const params = rosterParams(tab, page, q);
  return queryOptions({
    queryKey: eventKeys.roster(id, params),
    queryFn: ({ signal }) => readEvent(id, params, signal),
    staleTime: REFRESH_MS.rosterStale,
    placeholderData: keepPreviousData,
    networkMode: "always",
  });
}

export function useRoster(id: number) {
  const client = useQueryClient();
  const { pages, waiting, tab, q } = rosterView(useUrlParams());
  function search(term?: string) {
    if (term !== q)
      writeParams({ q: term, page: null, otherPage: null }, "push");
  }
  function setWaiting(next: boolean) {
    if (next === waiting) return;
    const target = next ? ROSTER_TAB.WAITLIST : ROSTER_TAB.ATTENDEES;
    writeParams({
      tab: next ? target : null,
      page: pages[target] > 1 ? pages[target] : null,
      otherPage: pages[tab] > 1 ? pages[tab] : null,
    });
  }
  const writing =
    useIsMutating({ mutationKey: eventKeys.registrations(id) }) > 0;
  const focus = {
    refetchOnWindowFocus: !writing,
    refetchOnReconnect: !writing,
  };
  const query = useQuery({
    ...rosterOptions(id, tab, pages[tab], q),
    ...focus,
  });
  const personalOptions = rosterOptions(
    id,
    ROSTER_TAB.PERSONAL,
    pages.personal,
  );
  // No browser registration means there is no personal page to refresh.
  const [hasPersonal, setHasPersonal] = useState(() =>
    Boolean(client.getQueryData(personalOptions.queryKey)?.pagination.total),
  );
  const personal = useQuery({
    ...personalOptions,
    ...focus,
    enabled: hasPersonal,
  });
  const [initial] = useState(() => query.data);
  const current = query.data ?? initial;
  const own = personal.data;
  const data: EventView | undefined = current && {
    ...current,
    guests: current.tab === tab ? current.guests : [],
    personal: own?.guests ?? [],
    personalTotal: own?.pagination.total ?? 0,
    pages: {
      ...pages,
      [tab]:
        !query.isPlaceholderData && query.data && current.tab === tab
          ? current.pagination.page
          : pages[tab],
      personal: own?.pagination.page ?? pages.personal,
    },
  };
  function go(section: keyof RosterPages, page: number) {
    writeParams({
      [section === ROSTER_TAB.PERSONAL ? "personalPage" : "page"]:
        page > 1 ? page : null,
    });
  }
  // A successful write invalidates all pages. Fetch only the destination and
  // the private panel, then switch tabs with the destination already cached.
  async function refresh(showWaitlist: boolean) {
    const target = showWaitlist ? ROSTER_TAB.WAITLIST : ROSTER_TAB.ATTENDEES;
    const results = await Promise.allSettled([
      client.fetchQuery(rosterOptions(id, target, pages[target], q)),
      client.fetchQuery(personalOptions),
    ]);
    if (results[0].status === "rejected" || results[1].status === "rejected")
      return null;
    setHasPersonal(results[1].value.pagination.total > 0);
    setWaiting(showWaitlist);
    return results[1].value.guests;
  }
  function retry() {
    if (query.isError) void query.refetch();
    if (personal.isError) void personal.refetch();
  }
  return {
    data,
    q,
    search,
    query,
    go,
    waiting,
    setWaiting,
    refresh,
    retry,
    offline: query.isError || personal.isError,
    changing:
      query.isPending || query.isPlaceholderData || personal.isPlaceholderData,
  };
}
