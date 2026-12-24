import { FAILURE } from "@/constants/http";
import { owner } from "@/lib/session/browser";
import { AppError } from "@/lib/app-error";
import { notFound } from "next/navigation";
import { HydrationBoundary } from "@tanstack/react-query";
import { prefetchEvent } from "@/features/events/server/prefetch";
import { type Context } from "@/lib/http/server";
import { idSchema } from "@/lib/schemas";
import { EventDetails } from "@/features/events/components/event-details";
import { pageParams, type PagePropsQuery } from "@/lib/url-state";
import { rosterView } from "@/features/events/view-params";
import { cache } from "react";
import { pageMetadata } from "@/lib/seo";
import { PATHS } from "@/constants/events";

type Props = Context & PagePropsQuery;
// Both Next entry points share a single request-scoped read, including the current owner.
const load = cache(async (rawId: string, search: string) => {
  const id = idSchema.safeParse(rawId);
  if (!id.success) notFound();
  try {
    return await prefetchEvent(
      id.data,
      await owner(),
      rosterView(new URLSearchParams(search)),
    );
  } catch (error) {
    if (error instanceof AppError && error.code === FAILURE.EVENT_NOT_FOUND)
      notFound();
    throw error;
  }
});
async function readPage({ params, searchParams }: Props) {
  return load((await params).id, (await pageParams(searchParams)).toString());
}
export async function generateMetadata(props: Props) {
  const { event } = await readPage(props);
  const date = new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(event.startsAt));
  return pageMetadata(
    PATHS.event(event.id),
    event.title,
    event.title +
      " · " +
      date +
      " UTC. View event details and seat availability.",
  );
}
export default async function EventPage(props: Props) {
  const { event, state } = await readPage(props);
  return (
    <HydrationBoundary state={state}>
      <EventDetails key={event.id} id={event.id} now={Date.now()} />
    </HydrationBoundary>
  );
}
