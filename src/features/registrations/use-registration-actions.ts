"use client";
import { toast } from "sonner";
import { FAILURE } from "@/constants/http";
import { useEffect, useRef, useState } from "react";
import { useRegistrationMutations } from "./use-registration-mutations";
import type { EventView, Guest } from "../events/event.types";
import { errorText, RequestError } from "@/lib/http/request-error";

import type { useRoster } from "./use-roster";
import { ACTION } from "@/constants/registrations";
import type { SignupInput } from "./registration.schema";

export function useRegistrationActions(
  event: EventView,
  now: number,
  {
    go,
    waiting,
    setWaiting,
    refresh,
    retry,
    offline,
    changing,
  }: ReturnType<typeof useRoster>,
) {
  const { join, cancel, pending } = useRegistrationMutations(event.id);
  const [refreshing, setRefreshing] = useState<typeof pending>(null);
  const [closed, setClosed] = useState(Date.parse(event.startsAt) <= now);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [retryTab, setRetryTab] = useState<boolean | null>(null);
  const active = pending ?? refreshing;
  const busy = active !== null || changing;
  const previous = useRef(event.personal);
  useEffect(() => {
    const end = Date.parse(event.startsAt);
    let timer: ReturnType<typeof setTimeout>;
    function check() {
      const remaining = end - Date.now();
      if (remaining <= 0) setClosed(true);
      else timer = setTimeout(check, Math.min(remaining, 2147483647));
    }
    check();
    return () => clearTimeout(timer);
  }, [event.startsAt]);
  useEffect(() => {
    const promoted = event.personal.find(
      (g) =>
        !g.position &&
        previous.current.some((old) => old.id === g.id && old.position),
    );
    previous.current = event.personal;
    if (promoted && !active) {
      setMessage(promoted.name + " now has a confirmed seat.");
      setWaiting(false);
    }
  }, [event.personal, active, setWaiting]);
  async function mutate(action: { input: SignupInput } | { guest: Guest }) {
    if (busy || closed) return false;

    setMessage("");
    setError("");
    let showWaitlist = waiting;
    try {
      if ("input" in action) {
        const { position } = await join.mutateAsync(action.input);
        toast.success(position ? "Joined the waitlist" : "Seat reserved");
        showWaitlist = Boolean(position);
        setMessage(
          position
            ? "You’re #" + position + " on the waitlist."
            : "Your seat is confirmed!",
        );
      } else {
        const { promoted } = await cancel.mutateAsync(action.guest.id);
        toast.success("Cancellation successful");

        setMessage(
          promoted
            ? "Registration canceled. " + promoted.name + " now has a seat."
            : "Registration canceled.",
        );
      }
      setRefreshing("input" in action ? ACTION.JOIN : ACTION.CANCEL);
      const personal = await refresh(showWaitlist);
      // The cancellation receipt already describes any promotion from this write.
      if (personal) previous.current = personal;
      else setRetryTab(showWaitlist);
      return true;
    } catch (err) {
      if (
        err instanceof RequestError &&
        err.code === FAILURE.REGISTRATION_CLOSED
      )
        setClosed(true);
      setError(errorText(err));
      return false;
    } finally {
      setRefreshing(null);
    }
  }
  return {
    event,
    pending: active,
    clearError: () => setError(""),
    busy,
    closed,
    error,
    offline: offline || retryTab !== null,
    staleAfterWrite: retryTab !== null,
    message,
    mutate,
    waiting,
    setWaiting,
    go,

    retry: async () => {
      if (retryTab === null) return retry();
      const personal = await refresh(retryTab);
      if (personal) {
        previous.current = personal;
        setRetryTab(null);
      }
    },
  };
}
