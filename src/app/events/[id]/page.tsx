import { notFound } from "next/navigation";
import { getEvent, AppError } from "@/lib/events";
import { owner, type Context } from "@/lib/http";
import { idSchema } from "@/lib/schemas";
import { EventDetails } from "@/components/event-details";
export default async function EventPage({ params }: Context) {
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();
  try {
    const event = await getEvent(id.data, await owner());
    return <EventDetails key={event.id} initial={event} now={Date.now()} />;
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }
}
