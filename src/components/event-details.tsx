"use client";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Progress } from "./ui/progress";
import { Input } from "./ui/input";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Link2,
  LockKeyhole,
  Ticket,
  Users,
} from "lucide-react";
import { useState } from "react";
import type { EventView } from "@/lib/events";
import { Availability, Cover, Modal, Time } from "./shared";
import { useEvent, type Guest } from "./use-event";

export function EventDetails({
  initial,
  now,
}: {
  initial: EventView;
  now: number;
}) {
  const state = useEvent(initial, now);
  const { event, waiting, setWaiting, closed } = state;
  const left = Math.max(0, event.capacity - event.guests.length);
  const [copied, setCopied] = useState("");
  const confirmed = event.guests.slice(0, event.capacity);
  const queue = event.guests.slice(event.capacity);
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied("Copied");
    } catch {
      setCopied("Copy from address bar");
    }
    setTimeout(() => setCopied(""), 2400);
  }
  return (
    <>
      <div className="mb-6 flex items-center justify-between text-sm font-semibold">
        <Link href="/" className="flex items-center gap-2">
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
          <h1 className="mb-3 mt-6 text-4xl font-bold leading-tight tracking-[-.055em] sm:text-5xl">
            {event.title}
          </h1>
          <Time iso={event.startsAt} full />
        </section>
        <Signup state={state} left={left} />
        <section className="panel min-w-0 p-5 sm:p-7">
          <Tabs
            value={waiting ? "queue" : "attendees"}
            onValueChange={(value) => setWaiting(value === "queue")}
          >
            <TabsList
              aria-label="Guest lists"
              className="h-auto w-full justify-start gap-5 rounded-none border-b bg-transparent p-0"
            >
              {[
                {
                  id: "attendees",
                  label: "Attendees",
                  count: confirmed.length,
                },
                { id: "queue", label: "Waitlist", count: queue.length },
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
            <TabsContent value="attendees">
              <Roster people={confirmed} waiting={false} />
            </TabsContent>
            <TabsContent value="queue">
              <Roster people={queue} waiting />
            </TabsContent>
          </Tabs>
        </section>
      </div>
    </>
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

function Signup({
  state,
  left,
}: {
  state: ReturnType<typeof useEvent>;
  left: number;
}) {
  const { event, closed, busy, offline, error, message, mutate } = state;
  const [selected, select] = useState<Guest | null>(null);
  const mine = event.guests.filter((g) => g.mine);
  return (
    <aside className="panel min-w-0 p-6 sm:p-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <div className="flex items-center justify-between gap-1">
        <span className="muted flex items-center gap-2">
          <Users size={17} />
          {event.capacity - left} / {event.capacity} going
        </span>
        <Availability closed={closed} left={left} />
      </div>
      <Progress
        aria-label="Seats filled"
        className="mb-7 mt-3"
        value={(100 * (event.capacity - left)) / event.capacity}
      />
      <h2 className="heading">
        {closed
          ? "Registration closed"
          : left
            ? "Reserve a seat"
            : "Join the waitlist"}
      </h2>
      <p className="muted mt-1">
        {closed
          ? "This event has started."
          : left
            ? "Enter your details to save your spot."
            : "You’ll move up automatically when a seat opens."}
      </p>
      {!closed && (
        <form
          className="mt-6 grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void mutate({ form: e.currentTarget });
          }}
        >
          <label>
            Full name
            <Input
              autoComplete="name"
              name="name"
              placeholder="Alex Morgan"
              maxLength={60}
              required
            />
          </label>
          <label>
            Email address
            <Input
              autoComplete="email"
              type="email"
              name="email"
              placeholder="alex@example.com"
              maxLength={254}
              required
            />
          </label>
          <Button disabled={busy} size="lg">
            {busy ? "Saving…" : left ? "Reserve my seat" : "Join waitlist"}
            <ArrowRight size={18} />
          </Button>
          <small className="flex items-center gap-2 text-xs text-stone-600">
            <LockKeyhole size={15} className="shrink-0" />
            Email stays private. Cancel in this browser.
          </small>
        </form>
      )}
      {offline && (
        <p role="alert" className="muted mt-3">
          Couldn’t refresh. Retrying shortly.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}
      <div role="status">
        {message && (
          <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
            {message}
          </p>
        )}
      </div>
      {mine.map((g) => (
        <div
          key={g.id}
          className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4"
        >
          <div className="min-w-0">
            <strong className="block text-sm [overflow-wrap:anywhere]">
              {g.name}
            </strong>
            <span className="muted flex items-center gap-1">
              <Ticket size={16} />
              {g.position ? "Waitlist #" + g.position : "Confirmed"}
            </span>
          </div>
          {!closed && (
            <button
              className="text-sm font-semibold text-red-700"
              disabled={busy}
              onClick={() => select(g)}
            >
              Cancel registration
            </button>
          )}
        </div>
      ))}
      {selected && (
        <Modal title="Cancel registration?" close={() => select(null)}>
          <p className="mb-7 [overflow-wrap:anywhere]">
            {selected.name} will lose their spot. Registering again puts them at
            the end of the line.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => select(null)}>
              Go back
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                select(null);
                void mutate({ guest: selected });
              }}
            >
              Yes, cancel
            </Button>
          </div>
        </Modal>
      )}
    </aside>
  );
}
