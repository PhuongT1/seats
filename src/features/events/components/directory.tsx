"use client";
import { useEffect, useState } from "react";
import { REFRESH_MS } from "../event.constants";
import { CalendarDays } from "lucide-react";
import type { EventSummary } from "../event.types";
import { EventCard } from "./event-card";
import { useRouter } from "next/navigation";
export function Directory({
  events,
  now,
}: {
  events: EventSummary[];
  now: number;
}) {
  const [filter, setFilter] = useState("Upcoming");
  const [clock, setClock] = useState(now);
  const router = useRouter();
  useEffect(() => {
    function refresh() {
      if (!document.hidden) {
        setClock(Date.now());
        router.refresh();
      }
    }
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, REFRESH_MS.directory);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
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
