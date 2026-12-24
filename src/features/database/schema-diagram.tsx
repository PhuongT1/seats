import { KeyRound, Link2 } from "lucide-react";
import type { Snapshot } from "./inspector";
export function SchemaDiagram({ tables }: Pick<Snapshot, "tables">) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
      {["Event", "Registration"].map((name, i) => (
        <div key={name} className="contents">
          {i === 1 && (
            <div className="grid justify-items-center gap-1 text-sm">
              <div className="flex flex-col items-center gap-1 font-bold text-orange-700 lg:flex-row">
                <span>1</span>
                <span
                  aria-hidden
                  className="h-6 w-px bg-orange-400 lg:h-px lg:w-20"
                />
                <span>0..*</span>
              </div>
              <code className="text-xs">Event.id ← Registration.eventId</code>
            </div>
          )}
          <section className="panel overflow-hidden">
            <h2 className="flex items-center justify-between bg-stone-100 px-5 py-3 font-bold">
              {name}
              <span className="muted text-xs">{i ? "Child" : "Parent"}</span>
            </h2>
            <dl className="divide-y px-5">
              {tables
                .filter((c) => c.tableName === name)
                .map((c) => (
                  <div
                    key={c.columnName}
                    className="flex justify-between py-2 font-mono text-xs sm:text-sm"
                  >
                    <dt className="flex items-center gap-2">
                      {c.columnName}
                      {c.columnName === "id" && (
                        <span className="flex items-center gap-1 text-orange-700">
                          <KeyRound size={12} /> PK
                        </span>
                      )}
                      {c.columnName === "eventId" && (
                        <span className="flex items-center gap-1 text-indigo-700">
                          <Link2 size={12} /> FK
                        </span>
                      )}
                    </dt>
                    <dd className="text-stone-500">{c.type}</dd>
                  </div>
                ))}
            </dl>
            <p className="border-t px-5 py-3 text-xs font-medium">
              {i
                ? "Unique (eventId, email) · Index (eventId, id) · ON DELETE CASCADE"
                : "Index (startsAt, id) · Capacity 1–10,000"}
            </p>
          </section>
        </div>
      ))}
    </div>
  );
}
