import {
  useQuery,
  keepPreviousData,
  useIsMutating,
} from "@tanstack/react-query";
import { useState } from "react";
import { readEvent } from "@/services/events";
import { FIRST_PAGES, REFRESH_MS } from "../events/event.constants";
import { eventKeys } from "../events/event.queries";
import type { RosterPages } from "../events/paging";

export function useRoster(id: number) {
  const [pages, setPages] = useState<RosterPages>(FIRST_PAGES);
  const writing =
    useIsMutating({ mutationKey: eventKeys.registrations(id) }) > 0;
  const query = useQuery({
    queryKey: eventKeys.roster(id, pages),
    queryFn: ({ signal }) => readEvent(id, pages, signal),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: writing ? false : "always",
    refetchOnReconnect: !writing,
    refetchInterval: (q) =>
      writing ||
      (q.state.data &&
        Date.parse(q.state.data.startsAt) <= Date.now() &&
        !q.state.error)
        ? false
        : REFRESH_MS.roster,
    networkMode: "always",
  });
  function go(section: keyof RosterPages, page: number) {
    setPages({ ...(query.data?.pages ?? pages), [section]: page });
  }
  return { query, go };
}
