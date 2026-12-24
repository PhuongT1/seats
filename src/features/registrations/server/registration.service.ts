import type { Prisma } from "@prisma/client";
import { db } from "../../../lib/db";
import { AppError } from "../../../lib/app-error";
import { registrationSchema } from "../registration.schema";
import { waitlistPosition } from "../domain/queue";
import type { SignupResult, CancellationResult } from "../registration.types";

// Acquire the event lock before assigning sequence IDs or changing the queue.
function change<T>(
  eventId: number,
  write: (tx: Prisma.TransactionClient, capacity: number) => Promise<T>,
) {
  return db.$transaction(async (tx) => {
    const [event] = await tx.$queryRaw<
      { startsAt: Date; capacity: number }[]
    >`SELECT "startsAt",capacity FROM "Event" WHERE id = ${eventId} FOR UPDATE`;
    if (!event) throw new AppError("EVENT_NOT_FOUND");
    if (event.startsAt.getTime() <= Date.now())
      throw new AppError("REGISTRATION_CLOSED");
    return write(tx, event.capacity);
  });
}

export async function register(
  eventId: number,
  ownerHash: string,
  input: unknown,
): Promise<SignupResult> {
  const data = registrationSchema.parse(input);
  return change(eventId, async (tx, capacity) => {
    const [guest] = await tx.registration.createManyAndReturn({
      data: [{ ...data, eventId, ownerHash }],
      skipDuplicates: true,
      select: { id: true },
    });
    if (!guest) throw new AppError("EMAIL_REGISTERED");
    const ahead = await tx.registration.count({
      where: { eventId, id: { lt: guest.id } },
    });
    return {
      registrationId: guest.id,
      position: waitlistPosition(ahead, capacity),
    };
  });
}

export function cancel(
  eventId: number,
  id: number,
  ownerHash: string,
): Promise<CancellationResult> {
  return change(eventId, async (tx, capacity) => {
    const { count } = await tx.registration.deleteMany({
      where: { id, eventId, ownerHash },
    });
    if (!count) throw new AppError("REGISTRATION_NOT_FOUND");
    // A promotion happened only if the new last seat was behind the removed row.
    const lastSeat = await tx.registration.findFirst({
      where: { eventId },
      orderBy: { id: "asc" },
      skip: capacity - 1,
      select: { id: true, name: true },
    });
    return { promoted: lastSeat && lastSeat.id > id ? lastSeat : null };
  });
}
