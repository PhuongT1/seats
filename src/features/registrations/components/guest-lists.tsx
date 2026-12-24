import { SearchField } from "@/components/search-field";
import { GUEST_LIMITS } from "@/constants/registrations";
import { RosterSkeleton } from "./roster-skeleton";
import { ROSTER_TAB } from "@/constants/events";
import { PAGINATION } from "@/constants/pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pager } from "@/components/pager";
import type { RosterPages } from "@/features/events/paging";
import type { EventView, Guest } from "@/features/events/event.types";
export function GuestLists({
  event,
  go,
  busy,
  loading,
  failed,
  term,
  search,
  matches,
  saving,
  waiting,
  setWaiting,
}: {
  event: EventView;
  go: (section: keyof RosterPages, page: number) => void;
  busy: boolean;
  loading: boolean;
  failed: boolean;
  term?: string;
  search: (term?: string) => void;
  matches?: number;
  saving: boolean;
  waiting: boolean;
  setWaiting: (v: boolean) => void;
}) {
  const { guests, total, capacity, pages } = event;
  const section = waiting ? ROSTER_TAB.WAITLIST : ROSTER_TAB.ATTENDEES;
  const going = Math.min(total, capacity);
  const count = waiting ? total - going : going;
  const remaining =
    count - (pages[section] - PAGINATION.first) * PAGINATION.limit;
  const maxRows = Math.min(PAGINATION.limit, Math.max(2, going, total - going));

  return (
    <section aria-label="Event roster" className="panel min-w-0 p-5 sm:p-7">
      <Tabs
        value={section}
        onValueChange={(value) => setWaiting(value === ROSTER_TAB.WAITLIST)}
      >
        <TabsList
          aria-label="Guest lists"
          className="h-auto w-full justify-start gap-2 sm:gap-5 rounded-none border-b bg-transparent p-0"
        >
          {[
            {
              id: ROSTER_TAB.ATTENDEES,
              label: "Attendees",
              count: going,
            },
            {
              id: ROSTER_TAB.WAITLIST,
              label: "Waitlist",
              count: total - going,
            },
          ].map((tab) => (
            <TabsTrigger
              disabled={saving}
              key={tab.id}
              value={tab.id}
              className="rounded-none border-b-2 border-transparent px-0 pb-3 font-bold data-[state=active]:border-accent data-[state=active]:shadow-none sm:text-base"
            >
              {tab.label}
              <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs">
                {tab.count}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <SearchField
            label="Search guests"
            placeholder="Search by name"
            maxLength={GUEST_LIMITS.name}
            value={term ?? ""}
            onSearch={search}
            disabled={saving}
          />
        </div>
        {/* Reserve the same row tracks for short pages and the empty tab. */}
        <div
          className="mt-2 min-h-[var(--mobile-height)] sm:min-h-[var(--desktop-height)]"
          style={
            {
              "--mobile-height": maxRows * 3.75 + "rem",
              "--desktop-height": Math.ceil(maxRows / 2) * 3.75 + "rem",
            } as React.CSSProperties
          }
        >
          <TabsContent className="mt-0" aria-busy={loading} value={section}>
            {loading ? (
              <RosterSkeleton
                rows={
                  remaining > 0
                    ? Math.min(PAGINATION.limit, remaining)
                    : maxRows
                }
              />
            ) : failed ? (
              <p role="status" className="muted py-6 text-center">
                Roster unavailable.
              </p>
            ) : term && !guests.length ? (
              <p className="muted py-6 text-center">
                No matching names in this tab.
              </p>
            ) : (
              <Roster people={guests} waiting={waiting} />
            )}
          </TabsContent>
        </div>
      </Tabs>
      {failed ? (
        <div aria-hidden className="mt-3 h-[49px]" />
      ) : term && loading ? (
        <div aria-hidden className="mt-3 h-[49px] border-t pt-3">
          <div className="h-9 w-28 ml-auto rounded-full bg-stone-100 motion-safe:animate-pulse" />
        </div>
      ) : (
        <Pager
          filtered={Boolean(term)}
          label={section}
          size={PAGINATION.limit}
          total={loading ? count : (matches ?? count)}
          page={pages[section]}
          busy={busy}
          onPage={(page) => go(section, page)}
        />
      )}
    </section>
  );
}
function Roster({ people, waiting }: { people: Guest[]; waiting: boolean }) {
  if (!people.length)
    return (
      <p className="muted grid min-h-[var(--mobile-height)] place-items-center text-center sm:min-h-[var(--desktop-height)]">
        {waiting ? "No one is waiting." : "No attendees yet."}
      </p>
    );
  const colors = [
    "bg-orange-100",
    "bg-violet-100",
    "bg-teal-100",
    "bg-rose-100",
  ];
  return (
    <ol className="grid gap-x-4 sm:grid-cols-2">
      {people.map((g) => (
        <li
          key={g.id}
          className="flex min-w-0 items-center gap-3 py-2.5 text-sm font-semibold"
        >
          <span
            className={
              "grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs " +
              colors[g.id % 4]
            }
          >
            {waiting
              ? "#" + g.position
              : g.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((s) => Array.from(s)[0])
                  .join("")
                  .toUpperCase()}
          </span>
          <span className="break-words [overflow-wrap:anywhere]">{g.name}</span>
          {g.mine && <span className="text-xs text-stone-500">You</span>}
        </li>
      ))}
    </ol>
  );
}
