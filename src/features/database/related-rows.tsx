import { EventPicker } from "./event-picker";
import { ArrowUpRight } from "lucide-react";
import { eventPath } from "@/features/events/event.constants";
import Link from "next/link";
import type { Snapshot } from "./inspector";
export function RelatedRows({
  events,
  eventPage,
  eventPages,
  selected,
  current,
  total,
  rows,
  pages,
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
              href={eventPath(selected.id)}
              className="flex items-center gap-1 font-semibold"
            >
              Open event <ArrowUpRight size={16} />
            </Link>
          </div>
          <p className="mb-3 text-sm">
            <code>Registration.eventId = {selected.id}</code> · {total} rows
          </p>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead>
                <tr>
                  {[
                    "id",
                    "eventId",
                    "name",
                    "createdAt (UTC)",
                    "Status · derived",
                  ].map((label) => (
                    <th key={label} className="py-3 pr-5 font-semibold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr className="border-t" key={row.id}>
                    <td className="py-3 pr-5">{row.id}</td>
                    <td className="pr-5 font-mono text-indigo-700">
                      {row.eventId}
                    </td>
                    <td className="pr-5">{row.name}</td>
                    <td className="pr-5 text-stone-600">
                      {row.createdAt
                        .toISOString()
                        .slice(0, 19)
                        .replace("T", " ")}
                    </td>
                    <td>
                      <span
                        className={
                          "chip " +
                          (row.position
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-900")
                        }
                      >
                        {row.position
                          ? "Waitlist #" + row.position
                          : "Confirmed"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav className="my-4 flex gap-4 text-sm">
              {current > 1 && (
                <Link href={"?event=" + selected.id + "&page=" + (current - 1)}>
                  Previous
                </Link>
              )}
              {current} / {pages}
              {current < pages && (
                <Link href={"?event=" + selected.id + "&page=" + (current + 1)}>
                  Next
                </Link>
              )}
            </nav>
          )}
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
