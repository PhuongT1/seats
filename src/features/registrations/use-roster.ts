import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useState } from "react";
import type { EventView } from "../events/event.types";
import { readEvent } from "../events/event.api";
import { REFRESH_MS } from "../events/event.constants";
import type { RosterPages } from "../events/paging";

export function useRoster(initial: EventView, paused: boolean) {
  const [pages, setPages] = useState(initial.pages);
  const query = useQuery({
    queryKey: ["roster", initial.id, pages],
    queryFn: ({ signal }) => readEvent(initial.id, pages, signal),
    initialData: pages === initial.pages ? initial : undefined,
    placeholderData: keepPreviousData,
    enabled: !paused,
    refetchInterval: (q) =>
      q.state.data &&
      Date.parse(q.state.data.startsAt) <= Date.now() &&
      !q.state.error
        ? false
        : REFRESH_MS.roster,
    networkMode: "always",
  });
  const event = query.data ?? initial;
  function go(section: keyof RosterPages, page: number) {
    setPages({ ...event.pages, [section]: page });
  }
  return { query, event, go };
}
