import { PAGE_SIZE } from "@/constants/pagination";
import { db } from "@/lib/db";
import { PERIOD, SORT } from "@/constants/events";
import type { RosterPages } from "../paging";
import type { EventStore } from "./event.store";
import { readRoster } from "./roster";

export const eventStore: EventStore = {
  async list({ period, sort, cursor }) {
    const past = period === PERIOD.PAST;
    const events = await db.event.findMany({
      where: { startsAt: past ? { lte: new Date() } : { gt: new Date() } },
      orderBy: past
        ? [{ startsAt: "desc" }, { id: "desc" }]
        : sort === SORT.NEWEST
          ? [{ id: "desc" }]
          : [{ startsAt: "asc" }, { id: "asc" }],
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      take: PAGE_SIZE.directory + 1,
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
      .slice(0, PAGE_SIZE.directory)
      .map(({ startsAt, _count, ...event }) => ({
        ...event,
        startsAt: startsAt.toISOString(),
        total: _count.registrations,
      }));
    return {
      items,
      nextCursor:
        events.length > PAGE_SIZE.directory ? items[items.length - 1].id : null,
    };
  },
  create: (data) => db.event.create({ data, select: { id: true } }),
  async find(id, owner, pages: RosterPages) {
    return db.$transaction(
      async (tx) => {
        const event = await tx.event.findUnique({
          where: { id },
          include: { _count: { select: { registrations: true } } },
        });
        if (!event) return null;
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
  },
};
