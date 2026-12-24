import { Users } from "lucide-react";
import { Progress } from "@/components/ui/progress";
export function EventCapacity({
  capacity,
  total,
  closed,
  compact = false,
}: {
  capacity: number;
  total: number;
  closed: boolean;
  compact?: boolean;
}) {
  const filled = Math.min(capacity, total);
  return (
    <div className={compact ? "mt-6" : "mb-7"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="muted flex items-center gap-2">
          <Users size={16} />
          {filled} / {capacity} going
        </span>
        <Availability closed={closed} left={capacity - filled} />
      </div>
      <Progress
        aria-label="Seats filled"
        className={compact ? "mt-3 h-1.5" : "mt-3"}
        value={(100 * filled) / capacity}
      />
    </div>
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
