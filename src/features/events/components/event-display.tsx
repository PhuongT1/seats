"use client";
import { Clock3 } from "lucide-react";
import { useSyncExternalStore } from "react";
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
