"use client";
import { useInfiniteScroll } from "../use-infinite-scroll";
import { CardSkeletons } from "./card-skeletons";
import { useState } from "react";
import { CreateEvent } from "./create-event";
import { DirectoryFilters } from "./directory-filters";
import { CalendarDays, ChevronDown } from "lucide-react";
import { PendingButton } from "@/components/pending-button";
import { PERIOD, DEFAULT_FILTER } from "@/constants/events";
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
  const sentinel = useInfiniteScroll(
    (query.data?.pages.length ?? 0) > 1 &&
      query.hasNextPage &&
      !query.isFetching &&
      !query.isError,
    query.fetchNextPage,
  );
  // A new event between offset reads can shift the last card onto the next page.
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const visible = Array.from(
    new Map(items.map((item) => [item.id, item])).values(),
  );
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[clamp(1.3125rem,6.7vw,3.25rem)] font-bold leading-tight tracking-[-.06em]">
          Explore events<span className="text-[#f95431]">.</span>
        </h1>
        <CreateEvent />
      </div>
      <div className="mb-5">
        <DirectoryFilters
          period={filter}
          sort={sort}
          setFilter={setFilter}
          setSort={setSort}
        />
      </div>
      {query.isPending && <CardSkeletons />}
      <div className="event-grid">
        {visible.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            closed={filter === PERIOD.PAST}
          />
        ))}
      </div>
      <span className="sr-only" role="status">
        {visible.length} events shown
      </span>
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
      {query.hasNextPage && !query.isError && (
        <div ref={sentinel} className="mt-8 flex justify-center">
          <PendingButton
            variant="secondary"
            className="border bg-white px-7 hover:bg-stone-100"
            pending={query.isFetchingNextPage}
            disabled={query.isFetching}
            pendingText="Loading events…"
            onClick={() => query.fetchNextPage({ cancelRefetch: false })}
          >
            Load more <ChevronDown aria-hidden />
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
