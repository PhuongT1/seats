"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Check } from "lucide-react";
import { useState } from "react";
import { Cover } from "./event-display";
import { Modal } from "@/components/modal";
import { errorText } from "@/lib/http/client";
import { PendingButton } from "@/components/pending-button";
import { COVERS, EVENT_LIMITS } from "../event.constants";
import { createEvent, eventPath } from "../event.api";
export function CreateEvent() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus size={18} />
        Create event
      </Button>
      {open && <EventForm close={() => setOpen(false)} />}
    </>
  );
}
function EventForm({ close }: { close: () => void }) {
  const [cover, setCover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const { id } = await createEvent({
        title: String(form.get("title")),
        capacity: Number(form.get("capacity")),
        startsAt: new Date(String(form.get("time"))).toISOString(),
        cover,
      });
      window.location.assign(eventPath(id));
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }
  return (
    <Modal title="Create event" close={close} busy={busy}>
      <form onSubmit={submit} aria-busy={busy} className="grid min-w-0 gap-5">
        <fieldset disabled={busy} className="grid min-w-0 gap-4">
          <label>
            Event title
            <Input
              name="title"
              required
              maxLength={EVENT_LIMITS.title}
              placeholder="Saturday book club"
            />
          </label>
          <label>
            Date and time · {Intl.DateTimeFormat().resolvedOptions().timeZone}
            <Input type="datetime-local" name="time" required />
          </label>
          <label>
            Seat capacity
            <Input
              type="number"
              name="capacity"
              min={1}
              max={EVENT_LIMITS.capacity}
              defaultValue="10"
              required
            />
          </label>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">
              Cover artwork
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {COVERS.map((theme, i) => (
                <button
                  key={theme}
                  type="button"
                  aria-label={theme}
                  aria-pressed={cover === i}
                  onClick={() => setCover(i)}
                  className="relative rounded-xl aria-pressed:ring-2 aria-pressed:ring-black aria-pressed:ring-offset-2"
                >
                  <Cover index={i} className="aspect-[2] rounded-xl" />
                  {i === cover && (
                    <Check
                      size={20}
                      className="absolute bottom-1 right-1 rounded-full bg-black p-0.5 text-white"
                    />
                  )}
                </button>
              ))}
            </div>
          </fieldset>
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <PendingButton type="submit" pending={busy} pendingText="Creating…">
          Create event
        </PendingButton>
      </form>
    </Modal>
  );
}
