import { rosterParams } from "../paging";
import { ROSTER_TAB } from "@/constants/events";
import { PAGINATION } from "@/constants/pagination";
import { QueryClient, dehydrate, type QueryKey } from "@tanstack/react-query";
import { listEvents, getEvent } from "./event.service";
import { eventKeys, directoryOptions } from "../event.queries";
import type { DirectoryFilter } from "../paging";
import { rosterView } from "../view-params";

// Prefetch records failures in the cache. Propagate them to Next's error/404 boundary.
function snapshot(client: QueryClient, key: QueryKey) {
  const state = client.getQueryState(key);
  if (state?.status === "error") throw state.error;
  return dehydrate(client);
}
export async function prefetchDirectory(
  filter: DirectoryFilter,
  depth: number,
) {
  const client = new QueryClient();
  const options = directoryOptions(filter);
  await client.prefetchInfiniteQuery({
    ...options,
    pages: Math.min(depth, PAGINATION.ssrPages),
    queryFn: ({ pageParam }) =>
      listEvents({ ...options.queryKey[1], page: String(pageParam) }),
  });
  return snapshot(client, options.queryKey);
}
export async function prefetchEvent(
  id: number,
  ownerHash: string | null,
  { tab: selected, pages, q }: ReturnType<typeof rosterView> = rosterView(
    new URLSearchParams(),
  ),
) {
  const client = new QueryClient();
  const tabs = ownerHash ? [selected, ROSTER_TAB.PERSONAL] : [selected];
  const [event] = await Promise.all(
    tabs.map((tab) =>
      client.fetchQuery({
        queryKey: eventKeys.roster(id, rosterParams(tab, pages[tab], q)),
        queryFn: () =>
          getEvent(id, ownerHash, {
            tab,
            page: String(pages[tab]),
            ...(tab === selected && q ? { q } : {}),
          }),
      }),
    ),
  );
  return {
    state: dehydrate(client),
    event: { title: event.title, startsAt: event.startsAt, id: event.id },
  };
}
