import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, LockKeyhole, Ticket } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { EventCapacity } from "@/features/events/components/event-capacity";
import type { Guest } from "@/features/events/event.types";
import type { useEvent } from "../use-event";
export function Signup({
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
      <EventCapacity
        capacity={event.capacity}
        total={event.guests.length}
        closed={closed}
      />{" "}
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
