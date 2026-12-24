"use client";
import { useEffect, useState } from "react";
import type { EventView } from "@/lib/events";
import { errorText, send } from "./shared";

type Mutation = { event: EventView; registrationId: number | null };
export type Guest = EventView["guests"][number];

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
      const result =
        "form" in action
          ? await send<Mutation>(
              url,
              Object.fromEntries(new FormData(action.form)),
            )
          : await send<Mutation>(url + "/" + action.guest.id);
      const next = result.event;
      setEvent(next);
      setOffline(false);
      if ("form" in action) {
        action.form.reset();
        const guest = next.guests.find((g) => g.id === result.registrationId)!;
        setWaiting(Boolean(guest.position));
        setMessage(
          guest.position
            ? "You’re #" + guest.position + " on the waitlist."
            : "Your seat is confirmed!",
        );
      } else {
        const promoted =
          action.guest.position === 0 && next.guests.length >= next.capacity;
        const name = next.guests[next.capacity - 1]?.name;
        setWaiting(false);
        setMessage(
          promoted
            ? "Registration canceled. " + name + " now has a seat."
            : "Registration canceled.",
        );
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
