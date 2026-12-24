import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { eventSchema, registrationSchema } from "./schemas";

export class AppError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function listEvents() {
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
  client: Prisma.TransactionClient = db,
) {
  const event = await client.event.findUnique({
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
      position: Math.max(0, index + 1 - event.capacity),
    })),
  };
}
export type EventView = Awaited<ReturnType<typeof getEvent>>;
export type EventSummary = Awaited<ReturnType<typeof listEvents>>[number];

// Serialize changes per event before assigning sequence IDs. The first N
// remaining IDs own seats, so cancellation never needs a second status write.
function change(
  eventId: number,
  owner: string,
  write: (tx: Prisma.TransactionClient) => Promise<number | null>,
) {
  return db.$transaction(async (tx) => {
    const [event] = await tx.$queryRaw<
      { startsAt: Date }[]
    >`SELECT "startsAt" FROM "Event" WHERE id = ${eventId} FOR UPDATE`;
    if (!event) throw new AppError(404, "Event not found.");
    if (event.startsAt.getTime() <= Date.now())
      throw new AppError(409, "Registration has closed.");
    const registrationId = await write(tx);
    const eventView = await getEvent(eventId, owner, tx);
    return { event: eventView, registrationId };
  });
}

export async function register(eventId: number, owner: string, input: unknown) {
  const data = registrationSchema.parse(input);
  return change(eventId, owner, async (tx) => {
    const [guest] = await tx.registration.createManyAndReturn({
      data: [{ ...data, eventId, ownerHash: owner }],
      skipDuplicates: true,
      select: { id: true },
    });
    if (!guest)
      throw new AppError(
        409,
        "This email is already registered for this event.",
      );
    return guest.id;
  });
}
export function cancel(eventId: number, id: number, owner: string) {
  return change(eventId, owner, async (tx) => {
    const { count } = await tx.registration.deleteMany({
      where: { eventId, id, ownerHash: owner },
    });
    if (!count)
      throw new AppError(404, "Registration unavailable in this browser.");
    return null;
  });
}
