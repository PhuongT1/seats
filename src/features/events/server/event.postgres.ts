import { PAGINATION } from "@/constants/pagination";
import { db } from "@/lib/db";
import { PERIOD, EVENT_SORT_BY } from "@/constants/events";
import type { RosterQuery } from "../paging";
import type { EventStore } from "./event.store";
import { readRoster } from "./roster";

export const eventStore: EventStore = {
  async list({ period, sortBy, order, page, limit, q, days }) {
    const past = period === PERIOD.PAST;
    const now = new Date();
    const boundary = days
      ? new Date(now.getTime() + (past ? -1 : 1) * Number(days) * 86400000)
      : undefined;
    // Prisma uses ILIKE. Search for literal percent, underscore and backslash.
    const title = q?.replace(/[\\%_]/g, (char) => "\\" + char);
    const events = await db.event.findMany({
      where: {
        startsAt: past
          ? { lte: now, ...(boundary && { gte: boundary }) }
          : { gt: now, ...(boundary && { lte: boundary }) },
        ...(title && { title: { contains: title, mode: "insensitive" } }),
      },
      orderBy:
        sortBy === EVENT_SORT_BY.START
          ? [{ startsAt: order }, { id: order }]
          : [{ id: order }],
      skip: (page - 1) * limit,
      take: limit + 1,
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
      .slice(0, limit)
      .map(({ startsAt, _count, ...event }) => ({
        ...event,
        startsAt: startsAt.toISOString(),
        total: _count.registrations,
      }));
    return {
      items,
      page,
      limit,
      nextPage:
        events.length > limit && page < PAGINATION.maxPage ? page + 1 : null,
    };
  },
  create: (data) => db.event.create({ data, select: { id: true } }),
  async find(id, owner, params: RosterQuery) {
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
          params,
        );
        return { ...fields, startsAt: startsAt.toISOString(), ...roster };
      },
      { isolationLevel: "RepeatableRead" },
    );
  },
};
