"use client";
import { X, Clock3 } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      className="m-auto w-[94%] max-w-lg rounded-3xl p-6 shadow-2xl sm:p-8"
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 className="heading">{title}</h2>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="rounded-full bg-stone-100 p-2"
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Cover({
  index,
  className = "",
}: {
  index: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={"cover " + className}
      style={{ backgroundImage: "url(/covers/" + index + ".svg)" }}
    />
  );
}
const noopSubscribe = () => () => {};
// Render UTC on the server and during hydration, then use the viewer's zone.
export function useTimeZone() {
  return useSyncExternalStore(
    noopSubscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "UTC",
  );
}
export function Time({ iso, full = false }: { iso: string; full?: boolean }) {
  const date = new Date(iso);
  const timeZone = useTimeZone();
  return (
    <time dateTime={iso} className="muted flex items-center gap-2">
      <Clock3 size={16} className="shrink-0" />
      <span>
        {date.toLocaleString("en-US", {
          timeZone,
          weekday: full ? "long" : "short",
          month: full ? "long" : "short",
          day: "numeric",
          year: full ? "numeric" : undefined,
        })}{" "}
        ·{" "}
        {date.toLocaleTimeString("en-US", {
          timeZone,
          hour: "numeric",
          minute: "2-digit",
          timeZoneName: full ? "short" : undefined,
        })}
      </span>
    </time>
  );
}
export function Availability({
  closed,
  left,
}: {
  closed: boolean;
  left: number;
}) {
  return (
    <span
      className={
        "chip " +
        (closed
          ? "bg-stone-100 text-stone-600"
          : left
            ? "bg-[#e3f6eb] text-[#146545]"
            : "bg-[#fff0d8] text-[#8b4905]")
      }
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {closed
        ? "Closed"
        : left
          ? left + (left === 1 ? " seat left" : " seats left")
          : "Waitlist"}
    </span>
  );
}
export async function send<T>(url: string, data?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: data ? "POST" : "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Please try again.");
  return result;
}
export function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Please try again.";
}
