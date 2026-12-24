import { HydrationBoundary } from "@tanstack/react-query";
import { prefetchDirectory } from "@/features/events/server/prefetch";
import { Directory } from "@/features/events/components/directory";
import { DEFAULT_FILTER } from "@/constants/events";
import { directoryView } from "@/features/events/view-params";
import { pageParams, type PagePropsQuery } from "@/lib/url-state";
import { pageMetadata } from "@/lib/seo";
export async function generateMetadata({ searchParams }: PagePropsQuery) {
  const { filter, depth } = directoryView(await pageParams(searchParams));
  return pageMetadata(
    "/",
    "Explore events",
    "Discover upcoming events, check available seats and join a waitlist.",
    Boolean(
      filter.q ||
      filter.days ||
      filter.period !== DEFAULT_FILTER.period ||
      filter.sort !== DEFAULT_FILTER.sort ||
      depth > 1,
    ),
  );
}
export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: PagePropsQuery) {
  const { filter, depth } = directoryView(await pageParams(searchParams));
  return (
    <HydrationBoundary state={await prefetchDirectory(filter, depth)}>
      <Directory />
    </HydrationBoundary>
  );
}
