"use client";
import { useEffect, useState } from "react";
import type { EventView, Guest } from "../events/event.types";
import { errorText, RequestError } from "@/lib/http/client";
import { readEvent } from "../events/event.api";
import { REFRESH_MS } from "../events/event.constants";
import { joinEvent, cancelRegistration } from "./registration.api";
export function useEvent(initial: EventView, now: number) {
  const [event, setEvent] = useState(initial);
  const [pending, setPending] = useState<"join" | "cancel" | null>(null);
  const busy = pending !== null;
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [staleAfterWrite, setStaleAfterWrite] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [closed, setClosed] = useState(Date.parse(initial.startsAt) <= now);

  useEffect(() => {
    if (busy || closed) return;
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const next = await readEvent(event.id, controller.signal);
        if (controller.signal.aborted) return;
        setClosed(Date.parse(next.startsAt) <= Date.now());
        setOffline(false);
        setStaleAfterWrite(false);
        if (JSON.stringify(event.guests) !== JSON.stringify(next.guests)) {
          const previous = new Set(
            event.guests.filter((g) => g.mine && g.position).map((g) => g.id),
          );
          const promoted = next.guests.find(
            (g) => !g.position && previous.has(g.id),
          );
          setMessage(
            promoted ? promoted.name + " now has a confirmed seat." : "",
          );
          if (promoted) setWaiting(false);
          setEvent(next);
        }
      } catch {
        if (!controller.signal.aborted) setOffline(true);
      } finally {
        pending = false;
      }
    }
    const timer = setInterval(refresh, REFRESH_MS.roster);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [event, busy, closed]);

  async function mutate(action: { form: HTMLFormElement } | { guest: Guest }) {
    if (busy) return false;
    setPending("form" in action ? "join" : "cancel");
    setMessage("");
    setError("");

    try {
      if ("form" in action) {
        const data = new FormData(action.form);
        const { position } = await joinEvent(event.id, {
          name: String(data.get("name")),
          email: String(data.get("email")),
        });
        action.form.reset();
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
      // A failed refresh must not be reported as a failed registration.
      try {
        setEvent(await readEvent(event.id));
        setOffline(false);
        setStaleAfterWrite(false);
      } catch {
        setStaleAfterWrite(true);
        setOffline(true);
      }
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
    offline,
    staleAfterWrite,
    message,
    mutate,
    waiting,
    setWaiting,
  };
}
