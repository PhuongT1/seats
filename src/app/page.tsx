import { HydrationBoundary } from "@tanstack/react-query";
import { prefetchDirectory } from "@/features/events/server/prefetch";
import { Directory } from "@/features/events/components/directory";
export const dynamic = "force-dynamic";
export default async function Home() {
  return (
    <HydrationBoundary state={await prefetchDirectory()}>
      <Directory />
    </HydrationBoundary>
  );
}
