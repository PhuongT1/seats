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

export function useEvent(
  event: EventView,
  now: number,
  { query, go }: ReturnType<typeof useRoster>,
) {
  const { join, cancel, pending } = useRegistrationMutations(event.id);
  const [refreshing, setRefreshing] = useState<typeof pending>(null);
  const [closed, setClosed] = useState(Date.parse(event.startsAt) <= now);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [stale, setStale] = useState(false);
  const active = pending ?? refreshing;
  const busy = active !== null || query.isPlaceholderData;
  const previous = useRef(event.personal);
  useEffect(() => {
    if (Date.parse(event.startsAt) <= Date.now()) setClosed(true);
    if (query.isSuccess && !query.isPlaceholderData) setStale(false);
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
  }, [
    event,
    query.dataUpdatedAt,
    query.isSuccess,
    query.isPlaceholderData,
    active,
  ]);
  async function mutate(action: { input: SignupInput } | { guest: Guest }) {
    if (busy || closed) return false;

    setMessage("");
    setError("");
    try {
      if ("input" in action) {
        const { position } = await join.mutateAsync(action.input);
        toast.success(position ? "Joined the waitlist" : "Seat reserved");
        setWaiting(Boolean(position));
        setMessage(
          position
            ? "You’re #" + position + " on the waitlist."
            : "Your seat is confirmed!",
        );
      } else {
        const { promoted } = await cancel.mutateAsync(action.guest.id);
        toast.success("Cancellation successful");
        setWaiting(false);
        setMessage(
          promoted
            ? "Registration canceled. " + promoted.name + " now has a seat."
            : "Registration canceled.",
        );
      }
      setRefreshing("input" in action ? ACTION.JOIN : ACTION.CANCEL);
      const refresh = await query.refetch();
      // The cancellation receipt already describes any promotion from this write.
      if (refresh.isSuccess) previous.current = refresh.data.personal;
      setStale(refresh.isError);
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
    offline: query.isError,
    staleAfterWrite: stale,
    message,
    mutate,
    waiting,
    setWaiting,
    go,

    retry: query.refetch,
  };
}
