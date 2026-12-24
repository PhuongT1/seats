"use client";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { EventView, Guest } from "../events/event.types";
import { errorText, RequestError } from "@/lib/http/client";
import { joinEvent, cancelRegistration } from "./registration.api";
import { useRoster } from "./use-roster";
import type { SignupInput } from "./registration.schema";

export function useEvent(initial: EventView, now: number) {
  const client = useQueryClient();
  const [pending, setPending] = useState<"join" | "cancel" | null>(null);
  const [closed, setClosed] = useState(Date.parse(initial.startsAt) <= now);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [stale, setStale] = useState(false);
  const { event, query, go } = useRoster(initial, pending !== null);
  const busy = pending !== null || query.isPlaceholderData;
  const previous = useRef(initial.personal);
  useEffect(() => {
    if (Date.parse(event.startsAt) <= Date.now()) setClosed(true);
    if (query.isSuccess && !query.isPlaceholderData) setStale(false);
    const promoted = event.personal.find(
      (g) =>
        !g.position &&
        previous.current.some((old) => old.id === g.id && old.position),
    );
    previous.current = event.personal;
    if (promoted && !pending) {
      setMessage(promoted.name + " now has a confirmed seat.");
      setWaiting(false);
    }
  }, [
    event,
    query.dataUpdatedAt,
    query.isSuccess,
    query.isPlaceholderData,
    pending,
  ]);
  async function mutate(action: { input: SignupInput } | { guest: Guest }) {
    if (busy || closed) return false;
    setPending("input" in action ? "join" : "cancel");
    setMessage("");
    setError("");
    try {
      await client.cancelQueries({ queryKey: ["roster", event.id] });
      if ("input" in action) {
        const { position } = await joinEvent(event.id, action.input);
        setWaiting(Boolean(position));
        setMessage(
          position
            ? "You’re #" + position + " on the waitlist."
            : "Your seat is confirmed!",
        );
      } else {
        const { promoted } = await cancelRegistration(
          event.id,
          action.guest.id,
        );
        setWaiting(false);
        setMessage(
          promoted
            ? "Registration canceled. " + promoted.name + " now has a seat."
            : "Registration canceled.",
        );
      }
      void client.invalidateQueries({ queryKey: ["directory"] });
      client.removeQueries({
        queryKey: ["roster", event.id],
        type: "inactive",
        predicate: (q) => q.getObserversCount() === 0,
      });
      const refresh = await query.refetch();
      // The cancellation receipt already describes any promotion from this write.
      if (refresh.isSuccess) previous.current = refresh.data.personal;
      setStale(refresh.isError);
      return true;
    } catch (err) {
      if (err instanceof RequestError && err.code === "REGISTRATION_CLOSED")
        setClosed(true);
      setError(errorText(err));
      return false;
    } finally {
      setPending(null);
    }
  }
  return {
    event,
    pending,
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
