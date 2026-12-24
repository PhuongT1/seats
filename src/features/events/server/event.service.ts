import { db } from "../../../lib/db";
import { AppError } from "../../../lib/app-error";
import { eventSchema } from "../event.schema";
import { waitlistPosition } from "../../registrations/domain/queue";
import type { EventView, EventSummary } from "../event.types";
export async function listEvents(): Promise<EventSummary[]> {
  const events = await db.event.findMany({
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    include: { _count: { select: { registrations: true } } },
  });
  return events.map(({ startsAt, _count, ...event }) => ({
    ...event,
    startsAt: startsAt.toISOString(),
    total: _count.registrations,
  }));
}

export async function createEvent(input: unknown) {
  const data = eventSchema.parse(input);
  return db.event.create({ data, select: { id: true } });
}

export async function getEvent(
  id: number,
  owner: string | null,
): Promise<EventView> {
  const event = await db.event.findUnique({
    where: { id },
    include: {
      registrations: {
        orderBy: { id: "asc" },
        select: { id: true, name: true, ownerHash: true },
      },
    },
  });
  if (!event) throw new AppError(404, "Event not found.");
  const { registrations, startsAt, ...fields } = event;
  return {
    ...fields,
    startsAt: startsAt.toISOString(),
    guests: registrations.map(({ id, name, ownerHash }, index) => ({
      id,
      name,
      mine: ownerHash === owner,
      position: waitlistPosition(index, event.capacity),
    })),
  };
}
