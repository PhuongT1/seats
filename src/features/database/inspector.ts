import { PAGE_SIZE } from "@/constants/pagination";
import { db } from "../../lib/db";
import { waitlistPosition } from "../registrations/domain/queue";

import { pageWindow } from "./query";

// The inspector only reads application tables. Never expose connection details,
// emails, session digests or a user-supplied SQL statement.
export async function inspectDatabase(
  eventId: number | undefined,
  page: number,
  eventPage = 1,
) {
  return db.$transaction(
    async (tx) => {
      const tables = await tx.$queryRaw<
        { tableName: string; columnName: string; type: string }[]
      >`
 SELECT table_name::text AS "tableName", column_name::text AS "columnName",
 CASE WHEN data_type='character varying' THEN 'varchar('||character_maximum_length||')'
 WHEN data_type='character' THEN 'char('||character_maximum_length||')'
 WHEN data_type='timestamp with time zone' THEN 'timestamptz'
 ELSE data_type::text END AS type
 FROM information_schema.columns WHERE table_schema='public'
 AND table_name IN ('Event','Registration') ORDER BY table_name,ordinal_position`;
      const eventCount = await tx.event.count();
      const rank = eventId
        ? await tx.event.count({ where: { id: { lt: eventId } } })
        : undefined;
      const window = pageWindow(
        eventCount,
        rank === undefined
          ? eventPage
          : Math.floor(rank / PAGE_SIZE.inspector) + 1,
      );
      const events = await tx.event.findMany({
        orderBy: { id: "asc" },
        skip: window.skip,
        take: window.take,
        select: {
          id: true,
          title: true,
          capacity: true,
          startsAt: true,
          cover: true,
          _count: { select: { registrations: true } },
        },
      });
      const selected =
        events.find((e) => e.id === eventId) ??
        events.find((e) => e._count.registrations > e.capacity) ??
        events[0];
      const total = selected?._count.registrations ?? 0;
      const { pages, current, skip, take } = pageWindow(total, page);
      const rows = selected
        ? await tx.registration.findMany({
            where: { eventId: selected.id },
            select: { id: true, eventId: true, name: true, createdAt: true },
            orderBy: { id: "asc" },
            skip,
            take,
          })
        : [];
      return {
        eventPages: window.pages,
        eventPage: window.current,
        tables,
        events,
        selected,
        total,
        pages,
        current,
        rows: rows.map((row, i) => ({
          ...row,
          position: waitlistPosition(skip + i, selected!.capacity),
        })),
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
}

export type Snapshot = Awaited<ReturnType<typeof inspectDatabase>>;
