import { db } from "@/lib/db";
import { AppError } from "@/lib/app-error";
import { eventSchema } from "../event.schema";
import type { EventView, DirectoryPage } from "../event.types";
import { DIRECTORY_SIZE } from "../event.constants";
import { directorySchema, rosterSchema } from "../paging";
import { readRoster } from "./roster";

export async function listEvents(params: unknown = {}): Promise<DirectoryPage> {
  const { period, sort, cursor } = directorySchema.parse(params);
  const past = period === "Past";
  const events = await db.event.findMany({
    where: { startsAt: past ? { lte: new Date() } : { gt: new Date() } },
    orderBy: past
      ? [{ startsAt: "desc" }, { id: "desc" }]
      : sort === "Newest"
        ? [{ id: "desc" }]
        : [{ startsAt: "asc" }, { id: "asc" }],
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: DIRECTORY_SIZE + 1,
    select: {
      id: true,
      title: true,
      startsAt: true,
      capacity: true,
      cover: true,
      _count: { select: { registrations: true } },
    },
  });
  const items = events
    .slice(0, DIRECTORY_SIZE)
    .map(({ startsAt, _count, ...event }) => ({
      ...event,
      startsAt: startsAt.toISOString(),
      total: _count.registrations,
    }));
  return {
    items,
    nextCursor:
      events.length > DIRECTORY_SIZE ? items[items.length - 1].id : null,
  };
}

export async function createEvent(input: unknown) {
  const data = eventSchema.parse(input);
  return db.event.create({ data, select: { id: true } });
}

export async function getEvent(
  id: number,
  owner: string | null,
  params: unknown = {},
): Promise<EventView> {
  const pages = rosterSchema.parse(params);
  return db.$transaction(
    async (tx) => {
      const event = await tx.event.findUnique({
        where: { id },
        include: { _count: { select: { registrations: true } } },
      });
      if (!event) throw new AppError("EVENT_NOT_FOUND");
      const { startsAt, _count, ...fields } = event;
      const roster = await readRoster(
        tx,
        id,
        event.capacity,
        _count.registrations,
        owner,
        pages,
      );
      return { ...fields, startsAt: startsAt.toISOString(), ...roster };
    },
    { isolationLevel: "RepeatableRead" },
  );
}
