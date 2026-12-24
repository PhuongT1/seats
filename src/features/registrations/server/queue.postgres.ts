import { ORDER } from "@/constants/sorting";
import { db } from "@/lib/db";
import type { WithQueue } from "./registration.workflow";

export const withLockedQueue: WithQueue = (eventId, run) =>
  db.$transaction(async (tx) => {
    const [event] = await tx.$queryRaw<{ startsAt: Date; capacity: number }[]>`
   SELECT "startsAt",capacity FROM "Event" WHERE id = ${eventId} FOR UPDATE`;
    if (!event) return run(null);
    return run({
      ...event,
      async append(input, ownerHash) {
        const [row] = await tx.registration.createManyAndReturn({
          data: [{ ...input, eventId, ownerHash }],
          skipDuplicates: true,
          select: { id: true },
        });
        return row?.id ?? null;
      },
      countBefore: (id) =>
        tx.registration.count({ where: { eventId, id: { lt: id } } }),
      async removeOwned(id, ownerHash) {
        const { count } = await tx.registration.deleteMany({
          where: { id, eventId, ownerHash },
        });
        return count === 1;
      },
      lastSeat: () =>
        tx.registration.findFirst({
          where: { eventId },
          orderBy: { id: ORDER.ASC },
          skip: event.capacity - 1,
          select: { id: true, name: true },
        }),
    });
  });
