import { rosterParams } from "../paging";
import { ROSTER_TAB } from "@/constants/events";
import { PAGINATION } from "@/constants/pagination";
import { QueryClient, dehydrate, type QueryKey } from "@tanstack/react-query";
import { listEvents, getEvent } from "./event.service";
import { eventKeys, directoryOptions } from "../event.queries";
import { DEFAULT_FILTER } from "@/constants/events";

// Prefetch records failures in the cache. Propagate them to Next's error/404 boundary.
function snapshot(client: QueryClient, key: QueryKey) {
  const state = client.getQueryState(key);
  if (state?.status === "error") throw state.error;
  return dehydrate(client);
}
export async function prefetchDirectory() {
  const client = new QueryClient();
  const options = directoryOptions(DEFAULT_FILTER);
  await client.prefetchInfiniteQuery({
    ...options,
    queryFn: () => listEvents(options.queryKey[1]),
  });
  return snapshot(client, options.queryKey);
}
export async function prefetchEvent(id: number, ownerHash: string | null) {
  const client = new QueryClient();
  const tabs = ownerHash
    ? [ROSTER_TAB.ATTENDEES, ROSTER_TAB.PERSONAL]
    : [ROSTER_TAB.ATTENDEES];
  await Promise.all(
    tabs.map((tab) =>
      client.fetchQuery({
        queryKey: eventKeys.roster(id, rosterParams(tab, PAGINATION.first)),
        queryFn: () => getEvent(id, ownerHash, { tab }),
      }),
    ),
  );
  return dehydrate(client);
}
