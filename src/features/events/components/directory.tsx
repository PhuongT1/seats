"use client";
import { useInfiniteScroll } from "../use-infinite-scroll";
import { CardSkeletons } from "./card-skeletons";

import { CreateEvent } from "./create-event";
import { DirectoryFilters } from "./directory-filters";
import { CalendarDays, ChevronDown } from "lucide-react";
import { PendingButton } from "@/components/pending-button";
import { PERIOD } from "@/constants/events";

import { useDirectoryView } from "../use-directory-view";
import { EventCard } from "./event-card";

export function Directory() {
  const {
    filter: criteria,
    openEvent,
    restored,
    update,
    query,
    pages,
    more,
    hasMore,
  } = useDirectoryView();
  const { period: filter, sort, q, days } = criteria;
  const sentinel = useInfiniteScroll(
    pages.length > 1 && hasMore && !query.isFetching && !query.isError,
    more,
    restored,
  );
  // A new event between offset reads can shift the last card onto the next page.
  const items = pages.flatMap((page) => page.items);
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
          q={q}
          days={days}
          update={update}
        />
      </div>
      {query.isPending && <CardSkeletons />}
      <div className="event-grid">
        {visible.map((event) => (
          <EventCard
            key={event.id}
            onOpen={openEvent}
            event={event}
            closed={filter === PERIOD.PAST}
          />
        ))}
      </div>
      {query.isFetchingNextPage && (
        <div className="mt-5">
          <CardSkeletons />
        </div>
      )}
      <span className="sr-only" role="status">
        {visible.length} events shown
      </span>
      {query.isError && (
        <p role="alert" className="my-6 text-center text-sm text-red-800">
          Couldn’t load events.{" "}
          <button
            className="underline"
            onClick={() =>
              query.isFetchNextPageError ? more() : query.refetch()
            }
          >
            Try again
          </button>
        </p>
      )}
      {hasMore && !query.isError && (
        <div ref={sentinel} className="mt-8 flex justify-center">
          <PendingButton
            variant="secondary"
            className="border bg-white px-7 hover:bg-stone-100"
            pending={query.isFetchingNextPage}
            disabled={query.isFetching}
            pendingText="Loading events…"
            onClick={more}
          >
            Load more <ChevronDown aria-hidden />
          </PendingButton>
        </div>
      )}
      {query.isSuccess && !visible.length && (
        <div className="panel grid justify-items-center gap-3 py-20">
          <CalendarDays size={36} />
          <h2 className="heading">
            {q || days
              ? "No matching events"
              : "No " + filter.toLowerCase() + " events"}
          </h2>
          <p className="muted">
            {q || days
              ? "Try a different title or clear the filters."
              : filter === PERIOD.PAST
                ? "Events move here once they start."
                : "Create an event to get things started."}
          </p>
        </div>
      )}
    </>
  );
}
