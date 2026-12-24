"use client";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/form-field";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { eventFormSchema } from "../event.schema";
import { useCreateEvent } from "../use-create-event";
import { Plus, Check } from "lucide-react";
import { useState } from "react";
import { Cover } from "./event-display";
import { Modal } from "@/components/modal";
import { errorText } from "@/lib/http/request-error";
import { PendingButton } from "@/components/pending-button";
import { COVERS, EVENT_LIMITS } from "@/constants/events";

export function CreateEvent() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        className="max-[359px]:px-2 max-[359px]:text-xs max-sm:px-3 max-sm:gap-1 max-sm:text-[13px]"
        onClick={() => setOpen(true)}
      >
        <Plus size={18} />
        Create event
      </Button>
      {open && <EventForm close={() => setOpen(false)} />}
    </>
  );
}
function EventForm({ close }: { close: () => void }) {
  const [cover, setCover] = useState(0);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(eventFormSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: { capacity: 10 },
  });
  const mutation = useCreateEvent(close);
  const busy = isSubmitting || mutation.isPending || mutation.isSuccess;
  const error = mutation.error ? errorText(mutation.error) : "";
  const submit = handleSubmit((values) => {
    if (!busy) mutation.mutate({ ...values, cover });
  });
  return (
    <Modal title="Create event" close={close} busy={busy}>
      <form
        noValidate
        onSubmit={submit}
        aria-busy={busy}
        className="grid min-w-0 gap-5"
      >
        <fieldset disabled={busy} className="grid min-w-0 gap-4">
          <FormField
            label="Event title"
            {...register("title")}
            required
            error={errors.title?.message}
            maxLength={EVENT_LIMITS.title}
            placeholder="Saturday book club"
          />
          <FormField
            label={
              "Date and time · " +
              Intl.DateTimeFormat().resolvedOptions().timeZone
            }
            type="datetime-local"
            {...register("startsAt")}
            required
            error={errors.startsAt?.message}
          />
          <FormField
            label="Seat capacity"
            type="number"
            {...register("capacity", { valueAsNumber: true })}
            min={1}
            max={EVENT_LIMITS.capacity}
            required
            error={errors.capacity?.message}
          />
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
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </Button>
          <PendingButton type="submit" pending={busy} pendingText="Creating…">
            Create event
          </PendingButton>
        </div>
      </form>
    </Modal>
  );
}
