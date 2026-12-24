"use client";
import { PATHS } from "@/constants/events";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { PendingButton } from "@/components/pending-button";
export function EventPicker({
  events,
  id,
}: {
  events: { id: number; title: string }[];
  id?: number;
}) {
  const router = useRouter();
  const [pending, transition] = useTransition();
  return (
    <form
      className="my-4 flex flex-wrap gap-2"
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const event = Number(new FormData(e.currentTarget).get("event"));
        transition(() => {
          if (event === id) router.refresh();
          else
            router.push(PATHS.database + "?event=" + event, { scroll: false });
        });
      }}
    >
      <select
        aria-label="Event row"
        name="event"
        defaultValue={id}
        key={id}
        disabled={pending}
        className="min-w-0 flex-1 rounded-xl border bg-white px-3 text-sm"
      >
        {events.map((e) => (
          <option key={e.id} value={e.id}>
            #{e.id} · {e.title}
          </option>
        ))}
      </select>
      <PendingButton
        type="submit"
        disabled={!events.length}
        pending={pending}
        pendingText="Loading…"
        className="rounded-xl px-4"
      >
        View rows
      </PendingButton>
    </form>
  );
}
