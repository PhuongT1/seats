import { ArrowUpRight } from "lucide-react";
import { PATHS } from "@/constants/events";
import Link from "next/link";
import type { EventSummary } from "../event.types";
import { EventCapacity } from "./event-capacity";
import { Cover, Time, useTimeZone } from "./event-display";

export function EventCard({
  event,
  closed,
  onOpen,
}: {
  event: EventSummary;
  closed: boolean;
  onOpen: (id: number) => void;
}) {
  const { id, title, capacity, total, cover, startsAt } = event;
  const date = new Date(startsAt);
  const timeZone = useTimeZone();

  return (
    <Link
      prefetch={false}
      onNavigate={() => onOpen(id)}
      href={PATHS.event(id)}
      className="panel group flex min-w-0 flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-[1.94] overflow-hidden">
        <Cover
          index={cover}
          className="h-full transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-4 top-4 grid w-[53px] justify-items-center rounded-[14px] bg-white py-2 leading-none shadow-sm">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#d44224]">
            {date.toLocaleString("en-US", { month: "short", timeZone })}
          </span>
          <strong className="mt-0.5 text-[23px] tracking-tight">
            {date.toLocaleString("en-US", { day: "numeric", timeZone })}
          </strong>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-start justify-between gap-2">
          <h2 className="text-xl font-bold leading-tight tracking-[-.04em]">
            {title}
          </h2>
          <ArrowUpRight
            className="mt-1 shrink-0 transition-transform group-hover:translate-x-0.5"
            size={21}
          />
        </div>
        <Time iso={startsAt} />
        <div className="mt-auto">
          <EventCapacity
            capacity={capacity}
            total={total}
            closed={closed}
            compact
          />
        </div>
      </div>
    </Link>
  );
}
