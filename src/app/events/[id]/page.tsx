import { owner } from "@/lib/session/browser";
import { AppError } from "@/lib/app-error";
import { notFound } from "next/navigation";
import { getEvent } from "@/features/events/server/event.service";
import { type Context } from "@/lib/http/server";
import { idSchema } from "@/lib/schemas";
import { EventDetails } from "@/features/events/components/event-details";
export default async function EventPage({ params }: Context) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  try {
    const event = await getEvent(id.data, await owner());
    return <EventDetails key={event.id} initial={event} now={Date.now()} />;
  } catch (error) {
    if (error instanceof AppError && error.code === "EVENT_NOT_FOUND")
      notFound();
    throw error;
  }
}
