import type { Prisma } from "@prisma/client";
import { waitlistPosition } from "../../registrations/domain/queue";
import { PERSONAL_SIZE, ROSTER_SIZE } from "../event.constants";
import { pageStart, type RosterPages } from "../paging";

export async function readRoster(
  tx: Prisma.TransactionClient,
  eventId: number,
  capacity: number,
  total: number,
  owner: string | null,
  pages: RosterPages,
) {
  const confirmed = Math.min(total, capacity);
  const waiting = total - confirmed;
  const personalTotal = owner
    ? await tx.registration.count({ where: { eventId, ownerHash: owner } })
    : 0;
  const first = pageStart(confirmed, pages.attendees, ROSTER_SIZE);
  const second = pageStart(waiting, pages.waitlist, ROSTER_SIZE);
  const own = pageStart(personalTotal, pages.personal, PERSONAL_SIZE);
  async function section(skip: number, take: number) {
    if (!take) return [];
    const rows = await tx.registration.findMany({
      where: { eventId },
      orderBy: { id: "asc" },
      skip,
      take,
      select: { id: true, name: true, ownerHash: true },
    });
    return rows.map(({ id, name, ownerHash }, index) => ({
      id,
      name,
      mine: ownerHash === owner,
      position: waitlistPosition(skip + index, capacity),
    }));
  }
  const attendees = await section(
    first,
    Math.min(ROSTER_SIZE, confirmed - first),
  );
  const queue = await section(
    confirmed + second,
    Math.min(ROSTER_SIZE, waiting - second),
  );
  // Rank before filtering by owner. A guest outside the visible page can still cancel.
  const ownRows = personalTotal
    ? await tx.$queryRaw<{ id: number; name: string; ordinal: number }[]>`
 SELECT id,name,ordinal FROM (
 SELECT id,name,"ownerHash", (row_number() OVER (ORDER BY id))::int AS ordinal
 FROM "Registration" WHERE "eventId" = ${eventId}
 ) ranked WHERE "ownerHash" = ${owner} ORDER BY id LIMIT ${PERSONAL_SIZE} OFFSET ${own}`
    : [];
  return {
    total,
    guests: [...attendees, ...queue],
    personalTotal,
    personal: ownRows.map(({ id, name, ordinal }) => ({
      id,
      name,
      mine: true,
      position: waitlistPosition(ordinal - 1, capacity),
    })),
    pages: {
      attendees: first / ROSTER_SIZE + 1,
      waitlist: second / ROSTER_SIZE + 1,
      personal: own / PERSONAL_SIZE + 1,
    },
  };
}
