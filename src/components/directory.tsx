"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, Users, CalendarDays } from "lucide-react";
import Link from "next/link";
import type { EventSummary } from "@/lib/events";
import { Availability, Cover, Time, useTimeZone } from "./shared";

export function Directory({
  events,
  now,
}: {
  events: EventSummary[];
  now: number;
}) {
  const [filter, setFilter] = useState("Upcoming");
  const [clock, setClock] = useState(now);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const visible = events.filter((e) =>
    filter === "Past"
      ? Date.parse(e.startsAt) <= clock
      : Date.parse(e.startsAt) > clock,
  );
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[clamp(2.25rem,4vw,3.25rem)] font-bold leading-tight tracking-[-.06em]">
          Explore events<span className="text-[#f95431]">.</span>
        </h1>
        <div className="flex rounded-full bg-[#eeefea] p-1">
          {["Upcoming", "Past"].map((tab) => (
            <button
              key={tab}
              className="tab"
              aria-pressed={filter === tab}
              onClick={() => setFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((event) => (
          <EventCard key={event.id} event={event} closed={filter === "Past"} />
        ))}
      </div>
      {!visible.length && (
        <div className="panel grid justify-items-center gap-3 py-20">
          <CalendarDays size={36} />
          <h2 className="heading">No {filter.toLowerCase()} events</h2>
          <p className="muted">
            {filter === "Past"
              ? "Events move here once they start."
              : "Create an event to get things started."}
          </p>
        </div>
      )}
    </>
  );
}

function EventCard({
  event,
  closed,
}: {
  event: EventSummary;
  closed: boolean;
}) {
  const { id, title, capacity, total, cover, startsAt } = event;
  const date = new Date(startsAt);
  const timeZone = useTimeZone();
  const filled = Math.min(total, capacity);
  return (
    <Link
      prefetch={false}
      href={"/events/" + id}
      className="panel group overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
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
      <div className="p-5 sm:p-6">
        <div className="mb-2 flex items-start justify-between gap-2">
          <h2 className="text-[23px] font-bold leading-tight tracking-[-.04em]">
            {title}
          </h2>
          <ArrowUpRight
            className="mt-1 shrink-0 transition-transform group-hover:translate-x-0.5"
            size={21}
          />
        </div>
        <Time iso={startsAt} />
        <div className="mt-6 flex items-center justify-between gap-2">
          <span className="muted flex items-center gap-2">
            <Users size={16} />
            {filled} / {capacity} going
          </span>
          <Availability closed={closed} left={capacity - filled} />
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full rounded-full bg-[#ff623d]"
            style={{ width: (filled / capacity) * 100 + "%" }}
          />
        </div>
      </div>
    </Link>
  );
}
