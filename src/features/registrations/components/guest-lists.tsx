import { PAGE_SIZE } from "@/constants/pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pager } from "@/components/pager";
import type { RosterPages } from "@/features/events/paging";
import type { EventView, Guest } from "@/features/events/event.types";
export function GuestLists({
  event,
  go,
  busy,
  waiting,
  setWaiting,
}: {
  event: EventView;
  go: (section: keyof RosterPages, page: number) => void;
  busy: boolean;
  waiting: boolean;
  setWaiting: (v: boolean) => void;
}) {
  const { guests, total, capacity, pages } = event;
  const section = waiting ? "waitlist" : "attendees";
  const going = Math.min(total, capacity);
  const maxRows = Math.min(PAGE_SIZE.roster, Math.max(going, total - going));
  const hasPager = Math.max(going, total - going) > PAGE_SIZE.roster;
  const confirmed = guests.filter((g) => !g.position);
  const queue = guests.filter((g) => g.position);
  return (
    <section aria-label="Event roster" className="panel min-w-0 p-5 sm:p-7">
      <Tabs
        value={waiting ? "queue" : "attendees"}
        onValueChange={(value) => setWaiting(value === "queue")}
      >
        <TabsList
          aria-label="Guest lists"
          className="h-auto w-full justify-start gap-2 sm:gap-5 rounded-none border-b bg-transparent p-0"
        >
          {[
            {
              id: "attendees",
              label: "Attendees",
              count: going,
            },
            { id: "queue", label: "Waitlist", count: total - going },
          ].map((tab) => (
            <TabsTrigger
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
          <TabsContent className="mt-0" value="attendees">
            <Roster people={confirmed} waiting={false} />
          </TabsContent>
          <TabsContent className="mt-0" value="queue">
            <Roster people={queue} waiting />
          </TabsContent>
        </div>
      </Tabs>
      <div className={hasPager ? "pt-3 min-h-[3.8125rem]" : undefined}>
        {hasPager && (
          <Pager
            label={section}
            size={PAGE_SIZE.roster}
            total={waiting ? total - going : going}
            page={pages[section]}
            busy={busy}
            onPage={(page) => go(section, page)}
          />
        )}{" "}
      </div>
    </section>
  );
}
function Roster({ people, waiting }: { people: Guest[]; waiting: boolean }) {
  if (!people.length)
    return (
      <p className="muted py-6 text-center">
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
