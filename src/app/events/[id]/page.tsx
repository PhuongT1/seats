import { FAILURE } from "@/lib/http/contract";
import { owner } from "@/lib/session/browser";
import { AppError } from "@/lib/app-error";
import { notFound } from "next/navigation";
import { HydrationBoundary } from "@tanstack/react-query";
import { prefetchEvent } from "@/features/events/server/prefetch";
import { type Context } from "@/lib/http/server";
import { idSchema } from "@/lib/schemas";
import { EventDetails } from "@/features/events/components/event-details";
export default async function EventPage({ params }: Context) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  try {
    const state = await prefetchEvent(id.data, await owner());
    return (
      <HydrationBoundary state={state}>
        <EventDetails key={id.data} id={id.data} now={Date.now()} />
      </HydrationBoundary>
    );
  } catch (error) {
    if (error instanceof AppError && error.code === FAILURE.EVENT_NOT_FOUND)
      notFound();
    throw error;
  }
}
