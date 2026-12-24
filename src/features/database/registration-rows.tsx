"use client";
import { PendingButton } from "@/components/pending-button";
import { useRows } from "./use-rows";
import type { Snapshot } from "./inspector";
export function RegistrationRows({
  initial,
  eventId,
}: {
  initial: NonNullable<Snapshot["details"]>;
  eventId: number;
}) {
  const query = useRows(eventId, initial);
  const pages = query.data?.pages ?? [initial];
  const total = pages[0].pagination.total;
  const rows = pages.flatMap((p) => p.rows);
  return (
    <>
      {" "}
      <p className="mb-3 text-sm">
        <code>Registration.eventId = {eventId}</code> · {total} rows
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
                  {row.createdAt.slice(0, 19).replace("T", " ")}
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
                    {row.position ? "Waitlist #" + row.position : "Confirmed"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span role="status" className="muted">
          {rows.length} of {total} rows
        </span>
        {query.isError && <span role="alert">Couldn’t load rows.</span>}
        {(query.hasNextPage || query.isError) && (
          <PendingButton
            variant="secondary"
            pending={query.isFetching}
            pendingText="Loading rows…"
            onClick={() =>
              query.isError && !query.isFetchNextPageError
                ? query.refetch()
                : query.fetchNextPage()
            }
          >
            {query.isError ? "Try again" : "Load more"}
          </PendingButton>
        )}
      </div>
    </>
  );
}
