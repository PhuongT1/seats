import { HydrationBoundary } from "@tanstack/react-query";
import { prefetchDirectory } from "@/features/events/server/prefetch";
import { Directory } from "@/features/events/components/directory";
import { directoryView } from "@/features/events/view-params";
import { pageParams, type PagePropsQuery } from "@/lib/url-state";
export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: PagePropsQuery) {
  const { filter, depth } = directoryView(await pageParams(searchParams));
  return (
    <HydrationBoundary state={await prefetchDirectory(filter, depth)}>
      <Directory />
    </HydrationBoundary>
  );
}
