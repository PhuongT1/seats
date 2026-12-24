import { countedPage } from "@/lib/http/page-meta";
import { ORDER } from "@/constants/sorting";
import type { Prisma } from "@prisma/client";
import { ROSTER_TAB } from "@/constants/events";
import { waitlistPosition } from "../../registrations/domain/queue";
import { pageWindow } from "@/lib/page-window";
import type { RosterQuery } from "../paging";

export async function readRoster(
  tx: Prisma.TransactionClient,
  eventId: number,
  capacity: number,
  total: number,
  owner: string | null,
  { tab, page, limit, q }: RosterQuery,
) {
  const confirmed = Math.min(total, capacity);
  if (tab === ROSTER_TAB.PERSONAL) {
    const count = owner
      ? await tx.registration.count({ where: { eventId, ownerHash: owner } })
      : 0;
    const { skip, current } = pageWindow(count, page, limit);
    // Rank before filtering by browser to preserve the global FIFO position.
    const rows = count
      ? await tx.$queryRaw<{ id: number; name: string; ordinal: number }[]>`
 SELECT id,name,ordinal FROM (
 SELECT id,name,"ownerHash", (row_number() OVER (ORDER BY id))::int AS ordinal
 FROM "Registration" WHERE "eventId" = ${eventId}
 ) ranked WHERE "ownerHash" = ${owner} ORDER BY id LIMIT ${limit} OFFSET ${skip}`
      : [];
    return {
      tab,
      total,
      pagination: countedPage(current, limit, count),
      guests: rows.map(({ id, name, ordinal }) => ({
        id,
        name,
        mine: true,
        position: waitlistPosition(ordinal - 1, capacity),
      })),
    };
  }
  const waiting = tab === ROSTER_TAB.WAITLIST;
  if (q) {
    // Filter after ranking, so a match keeps its original seat or waitlist position.
    // Clamp in this same snapshot even when the last page disappeared.
    const rows = await tx.$queryRaw<
      {
        id: number;
        name: string;
        ownerHash: string;
        ordinal: number;
        matches: number;
      }[]
    >`
      WITH ranked AS (
        SELECT id, name, "ownerHash", row_number() OVER (ORDER BY id)::int AS ordinal
        FROM "Registration" WHERE "eventId" = ${eventId}
      ), matching AS (
        SELECT * FROM ranked
        WHERE (ordinal > ${capacity}) = ${waiting}
          AND strpos(lower(name), lower(${q})) > 0
      )
      SELECT *, count(*) OVER ()::int AS matches FROM matching
      ORDER BY ordinal LIMIT ${limit}
      OFFSET LEAST(${page - 1}, (SELECT (count(*) - 1) / ${limit} FROM matching)) * ${limit}`;
    const count = rows[0]?.matches ?? 0;
    const { current } = pageWindow(count, page, limit);
    return {
      tab,
      total,
      pagination: countedPage(current, limit, count),
      guests: rows.map(({ id, name, ownerHash, ordinal }) => ({
        id,
        name,
        mine: ownerHash === owner,
        position: waitlistPosition(ordinal - 1, capacity),
      })),
    };
  }
  const count = waiting ? total - confirmed : confirmed;
  const { skip: offset, current } = pageWindow(count, page, limit);
  const skip = offset + (waiting ? confirmed : 0);
  const rows = count
    ? await tx.registration.findMany({
        where: { eventId },
        orderBy: { id: ORDER.ASC },
        skip,
        take: Math.min(limit, count - offset),
        select: { id: true, name: true, ownerHash: true },
      })
    : [];
  return {
    tab,
    total,
    pagination: countedPage(current, limit, count),
    guests: rows.map(({ id, name, ownerHash }, index) => ({
      id,
      name,
      mine: ownerHash === owner,
      position: waitlistPosition(skip + index, capacity),
    })),
  };
}
