import { ORDER } from "@/constants/sorting";
import { countedPage } from "@/lib/http/page-meta";
import { PAGINATION } from "@/constants/pagination";
import { INSPECTOR_RELATIONS } from "@/constants/database";
import { Prisma } from "@prisma/client";
import { db } from "../../lib/db";
import { waitlistPosition } from "../registrations/domain/queue";

import { pageWindow } from "@/lib/page-window";

type RelationEnd = {
  [K in Prisma.ModelName]: {
    table: K;
    column: keyof Prisma.TypeMap["model"][K]["payload"]["scalars"] & string;
    note: string;
  };
}[Prisma.ModelName];

const relations: readonly { parent: RelationEnd; child: RelationEnd }[] =
  INSPECTOR_RELATIONS;
export const inspectorTables = [
  ...new Set(
    relations.flatMap(({ parent, child }) => [parent.table, child.table]),
  ),
];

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
 AND table_name IN (${Prisma.join(inspectorTables)}) ORDER BY table_name,ordinal_position`;
      const eventCount = await tx.event.count();
      const rank = eventId
        ? await tx.event.count({ where: { id: { lt: eventId } } })
        : undefined;
      const window = pageWindow(
        eventCount,
        rank === undefined
          ? eventPage
          : Math.floor(rank / PAGINATION.limit) + 1,
      );
      const events = await tx.event.findMany({
        orderBy: { id: ORDER.ASC },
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
      const details = selected
        ? await readRows(
            tx,
            selected.id,
            selected.capacity,
            selected._count.registrations,
            page,
          )
        : null;
      return {
        eventPages: window.pages,
        eventPage: window.current,
        tables,
        events,
        selected,
        details,
      };
    },
    { isolationLevel: "RepeatableRead" },
  );
}

async function readRows(
  tx: Prisma.TransactionClient,
  eventId: number,
  capacity: number,
  total: number,
  page: number,
  limit: number = PAGINATION.limit,
) {
  const { current, skip, take } = pageWindow(total, page, limit);
  const rows = await tx.registration.findMany({
    where: { eventId },
    select: { id: true, eventId: true, name: true, createdAt: true },
    orderBy: { id: ORDER.ASC },
    skip,
    take,
  });
  return {
    pagination: countedPage(current, limit, total),
    rows: rows.map((row, i) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
      position: waitlistPosition(skip + i, capacity),
    })),
  };
}
export function inspectRows(eventId: number, page: number, limit: number) {
  return db.$transaction(
    async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
        select: { capacity: true, _count: { select: { registrations: true } } },
      });
      return event
        ? readRows(
            tx,
            eventId,
            event.capacity,
            event._count.registrations,
            page,
            limit,
          )
        : null;
    },
    { isolationLevel: "RepeatableRead" },
  );
}
export type Snapshot = Awaited<ReturnType<typeof inspectDatabase>>;
