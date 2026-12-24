import { RegistrationRows } from "./registration-rows";
import { EventPicker } from "./event-picker";
import { ArrowUpRight } from "lucide-react";
import { PATHS } from "@/constants/events";
import Link from "next/link";
import type { Snapshot } from "./inspector";
export function RelatedRows({
  events,
  eventPage,
  eventPages,
  selected,
  details,
}: Omit<Snapshot, "tables">) {
  return (
    <section className="panel p-5 sm:p-7">
      <h2 className="heading">Explore related rows</h2>
      {eventPages > 1 && (
        <nav
          aria-label="Event rows"
          className="mt-4 flex flex-wrap items-center gap-4 text-sm"
        >
          {eventPage > 1 && (
            <Link href={"?eventPage=" + (eventPage - 1)}>Previous events</Link>
          )}
          Events · {eventPage} / {eventPages}
          {eventPage < eventPages && (
            <Link href={"?eventPage=" + (eventPage + 1)}>Next events</Link>
          )}
        </nav>
      )}
      <EventPicker
        id={selected?.id}
        events={events.map(({ id, title }) => ({ id, title }))}
      />
      {selected && (
        <>
          <div className="mb-4 flex flex-wrap justify-between gap-3 rounded-xl bg-stone-100 p-4 text-sm">
            <div>
              <code>Event.id = {selected.id}</code>
              <p className="my-1 font-bold [overflow-wrap:anywhere]">
                {selected.title}
              </p>
              Capacity {selected.capacity} · Cover {selected.cover} ·{" "}
              {selected.startsAt.toISOString().slice(0, 16).replace("T", " ")}{" "}
              UTC
            </div>
            <Link
              href={PATHS.event(selected.id)}
              className="flex items-center gap-1 font-semibold"
            >
              Open event <ArrowUpRight size={16} />
            </Link>
          </div>
          {details && (
            <RegistrationRows
              key={selected.id}
              eventId={selected.id}
              initial={details}
            />
          )}{" "}
          <p className="muted mt-4">
            Ordered by registration ID. The first {selected.capacity} rows hold
            seats. Status is calculated on read. Email and session hashes are
            excluded.
          </p>
        </>
      )}
    </section>
  );
}
