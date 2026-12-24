"use client";
import { useState } from "react";
import { CalendarDays, ArrowDownWideNarrow } from "lucide-react";
import { PendingButton } from "@/components/pending-button";
import { PERIOD, SORT, DEFAULT_FILTER } from "../event.constants";
import type { DirectoryFilter } from "../paging";
import { useDirectory } from "../use-directory";
import { EventCard } from "./event-card";

export function Directory() {
  const [filter, setFilter] = useState<DirectoryFilter["period"]>(
    DEFAULT_FILTER.period,
  );
  const [sort, setSort] = useState<DirectoryFilter["sort"]>(
    DEFAULT_FILTER.sort,
  );
  const query = useDirectory({ period: filter, sort });
  const visible = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[clamp(2.25rem,4vw,3.25rem)] font-bold leading-tight tracking-[-.06em]">
          Explore events<span className="text-[#f95431]">.</span>
        </h1>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {filter === PERIOD.UPCOMING && (
            <label className="flex items-center gap-1.5 rounded-full border bg-white px-2 min-[360px]:px-3 py-2 text-sm">
              <ArrowDownWideNarrow size={16} aria-hidden />
              <select
                aria-label="Sort events"
                className="bg-white font-semibold"
                value={sort}
                onChange={(e) =>
                  setSort(
                    Object.values(SORT).find((s) => s === e.target.value) ??
                      DEFAULT_FILTER.sort,
                  )
                }
              >
                {Object.values(SORT).map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          )}
          <div className="flex rounded-full bg-[#eeefea] p-1">
            {Object.values(PERIOD).map((tab) => (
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
      </div>
      {query.isPending && (
        <div role="status" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <span className="sr-only">Loading events…</span>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="aspect-square rounded-3xl bg-stone-200 motion-safe:animate-pulse"
            />
          ))}
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            closed={filter === PERIOD.PAST}
          />
        ))}
      </div>
      {query.isError && (
        <p role="alert" className="my-6 text-center text-sm text-red-800">
          Couldn’t load events.{" "}
          <button
            className="underline"
            onClick={() =>
              query.isFetchNextPageError
                ? query.fetchNextPage()
                : query.refetch()
            }
          >
            Try again
          </button>
        </p>
      )}
      {query.hasNextPage && !query.isFetchNextPageError && (
        <div className="mt-8 flex justify-center">
          <PendingButton
            pending={query.isFetchingNextPage}
            disabled={query.isFetching}
            pendingText="Loading events…"
            onClick={() => query.fetchNextPage()}
          >
            Load more
          </PendingButton>
        </div>
      )}
      {query.isSuccess && !visible.length && (
        <div className="panel grid justify-items-center gap-3 py-20">
          <CalendarDays size={36} />
          <h2 className="heading">No {filter.toLowerCase()} events</h2>
          <p className="muted">
            {filter === PERIOD.PAST
              ? "Events move here once they start."
              : "Create an event to get things started."}
          </p>
        </div>
      )}
    </>
  );
}
