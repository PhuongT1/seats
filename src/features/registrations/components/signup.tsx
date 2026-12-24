import { PAGINATION } from "@/constants/pagination";
import { PendingButton } from "@/components/pending-button";
import { ACTION, GUEST_LIMITS } from "@/constants/registrations";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/form-field";
import { Pager } from "@/components/pager";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registrationSchema } from "../registration.schema";
import {
  ArrowRight,
  LockKeyhole,
  Ticket,
  CircleX,
  RotateCcw,
} from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/modal";
import { EventCapacity } from "@/features/events/components/event-capacity";
import type { Guest } from "@/features/events/event.types";
import type { useRegistrationActions } from "../use-registration-actions";
export function Signup({
  state,
  left,
}: {
  state: ReturnType<typeof useRegistrationActions>;
  left: number;
}) {
  const {
    event,
    closed,
    busy,
    pending,
    clearError,
    offline,
    error,
    message,
    mutate,
  } = state;
  const [selected, select] = useState<Guest | null>(null);
  const mine = event.personal;
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    defaultValues: { name: "", email: "" },
    resolver: zodResolver(registrationSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const submit = handleSubmit(async (input) => {
    if (await mutate({ input })) reset();
  });
  return (
    <aside className="panel min-w-0 p-6 sm:p-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
      {!state.staleAfterWrite && (
        <>
          <EventCapacity
            capacity={event.capacity}
            total={event.total}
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
              aria-busy={pending === ACTION.JOIN}
              className="mt-6 grid min-w-0 gap-5"
              noValidate
              onSubmit={submit}
              onChange={clearError}
            >
              <FormField
                label="Full name"
                {...register("name")}
                error={errors.name?.message}
                disabled={busy}
                autoComplete="name"
                placeholder="Alex Morgan"
                maxLength={GUEST_LIMITS.name}
                required
              />
              <FormField
                label="Email address"
                {...register("email")}
                error={errors.email?.message}
                disabled={busy}
                autoComplete="email"
                type="email"
                placeholder="alex@example.com"
                maxLength={GUEST_LIMITS.email}
                required
              />
              <PendingButton
                type="submit"
                pending={pending === ACTION.JOIN}
                pendingText={left ? "Reserving…" : "Joining…"}
                disabled={busy || isSubmitting}
                size="lg"
              >
                {left ? "Reserve my seat" : "Join waitlist"}
                <ArrowRight size={18} />
              </PendingButton>
              <button
                type="button"
                disabled={
                  busy ||
                  isSubmitting ||
                  (!isDirty && !Object.keys(errors).length)
                }
                className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-black"
                onClick={() => {
                  reset();
                  clearError();
                }}
              >
                <RotateCcw size={15} aria-hidden />
                Clear form
              </button>
              <small className="flex items-center gap-2 text-xs text-stone-600">
                <LockKeyhole size={15} className="shrink-0" />
                Email stays private. Cancel from this browser.
              </small>
            </form>
          )}
        </>
      )}
      {offline && (
        <p role="alert" className="muted mt-3">
          Couldn’t refresh.{" "}
          <button className="underline" onClick={() => state.retry()}>
            Try again
          </button>
        </p>
      )}
      {error && !selected && (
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
      {!state.staleAfterWrite && mine.length > 0 && (
        <h3 className="mt-6 font-bold">Your registrations</h3>
      )}
      {!state.staleAfterWrite &&
        mine.map((g) => (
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
                type="button"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-red-200 px-3 text-sm font-semibold text-red-700 hover:bg-red-50"
                disabled={busy}
                onClick={() => {
                  clearError();
                  select(g);
                }}
              >
                <CircleX size={15} aria-hidden />
                Cancel registration
              </button>
            )}
          </div>
        ))}
      {!state.staleAfterWrite && event.personalTotal > PAGINATION.limit && (
        <Pager
          label="your registrations"
          page={event.pages.personal}
          total={event.personalTotal}
          size={PAGINATION.limit}
          busy={busy}
          onPage={(page) => state.go("personal", page)}
        />
      )}
      {selected && (
        <Modal
          title="Cancel registration?"
          busy={busy}
          close={() => {
            clearError();
            select(null);
          }}
        >
          <p className="mb-7 [overflow-wrap:anywhere]">
            {selected.name} will lose their spot. Registering again puts them at
            the end of the line.
          </p>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              disabled={busy}
              variant="secondary"
              onClick={() => {
                clearError();
                select(null);
              }}
            >
              Go back
            </Button>
            <PendingButton
              pending={pending === ACTION.CANCEL}
              pendingText="Canceling…"
              type="button"
              disabled={closed || busy}
              variant="destructive"
              onClick={async () => {
                if (await mutate({ guest: selected })) select(null);
              }}
            >
              Yes, cancel
            </PendingButton>
          </div>
        </Modal>
      )}
    </aside>
  );
}
