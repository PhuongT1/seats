"use client";
import { fromDirectory } from "../directory-return";
import EventLoading from "./event-loading";
import Link from "next/link";
import { ArrowLeft, Check, Link2 } from "lucide-react";
import { useState } from "react";
import type { EventView } from "../event.types";
import { Cover, Time } from "./event-display";
import { useRoster } from "@/features/registrations/use-roster";
import { useRegistrationActions } from "@/features/registrations/use-registration-actions";
import { Signup } from "@/features/registrations/components/signup";
import { GuestLists } from "@/features/registrations/components/guest-lists";
export function EventDetails({ id, now }: { id: number; now: number }) {
  const roster = useRoster(id);
  if (!roster.data) {
    if (roster.query.isError)
      return (
        <p role="alert">
          Couldn’t load this event.{" "}
          <button onClick={() => roster.query.refetch()}>Try again</button>
        </p>
      );
    return <EventLoading />;
  }
  return <Details roster={roster} data={roster.data} now={now} />;
}
function Details({
  roster,
  data,
  now,
}: {
  roster: ReturnType<typeof useRoster>;
  data: EventView;
  now: number;
}) {
  const state = useRegistrationActions(data, now, roster);
  const { event, waiting, setWaiting } = state;
  const left = Math.max(0, event.capacity - event.total);
  const [copied, setCopied] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.origin + location.pathname);
      setCopied("Copied");
    } catch {
      setCopied("Copy from address bar");
    }
    setTimeout(() => setCopied(""), 2400);
  }
  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2 items-center justify-between text-sm font-semibold">
        <Link
          href="/"
          onNavigate={(ev) => {
            if (fromDirectory(event.id)) {
              ev.preventDefault();
              history.back();
            }
          }}
          className="flex items-center gap-2"
        >
          <ArrowLeft size={17} />
          All events
        </Link>
        <button onClick={copy} className="flex items-center gap-2">
          {copied ? <Check size={17} /> : <Link2 size={17} />}
          {copied || "Copy link"}
        </button>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.65fr_1fr] lg:gap-8">
        <section className="min-w-0">
          <Cover index={event.cover} className="aspect-[2.12] rounded-[24px]" />
          <h1 className="mb-3 mt-6 [overflow-wrap:anywhere] text-4xl font-bold leading-tight tracking-[-.055em] sm:text-5xl">
            {event.title}
          </h1>
          <Time iso={event.startsAt} full />
        </section>
        <Signup state={state} left={left} />
        {!state.staleAfterWrite && (
          <GuestLists
            event={event}
            go={state.go}
            busy={state.busy}
            loading={roster.query.isPending || roster.query.isPlaceholderData}
            term={roster.q}
            search={roster.search}
            matches={roster.query.data?.pagination.total}
            saving={state.pending !== null}
            failed={roster.query.isError && !roster.query.data}
            waiting={waiting}
            setWaiting={setWaiting}
          />
        )}
      </div>
    </>
  );
}
