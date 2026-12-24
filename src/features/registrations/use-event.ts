"use client";
import { useEffect, useState } from "react";
import type { EventView, Guest } from "../events/event.types";
import type { SignupResult, CancellationResult } from "./registration.types";
import { send, errorText } from "@/lib/api-client";
export function useEvent(initial: EventView, now: number) {
  const [event, setEvent] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [closed, setClosed] = useState(Date.parse(initial.startsAt) <= now);
  const path = "/api/events/" + event.id;
  useEffect(() => {
    if (busy || closed) return;
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const response = await fetch(path, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw Error();
        const next: EventView = await response.json();
        if (controller.signal.aborted) return;
        setClosed(Date.parse(next.startsAt) <= Date.now());
        setOffline(false);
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
    const timer = setInterval(refresh, 10000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [event, busy, closed, path]);

  async function mutate(action: { form: HTMLFormElement } | { guest: Guest }) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    const url = path + "/registrations";
    try {
      if ("form" in action) {
        const { position } = await send<SignupResult>(
          url,
          Object.fromEntries(new FormData(action.form)),
        );
        action.form.reset();
        setWaiting(Boolean(position));
        setMessage(
          position
            ? "You’re #" + position + " on the waitlist."
            : "Your seat is confirmed!",
        );
      } else {
        const { promoted } = await send<CancellationResult>(
          url + "/" + action.guest.id,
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
        const response = await fetch(path, { cache: "no-store" });
        if (!response.ok) throw Error();
        setEvent(await response.json());
        setOffline(false);
      } catch {
        setOffline(true);
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return {
    event,
    busy,
    closed,
    error,
    offline,
    message,
    mutate,
    waiting,
    setWaiting,
  };
}
