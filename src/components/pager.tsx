import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./ui/button";
export interface PagerProps {
  label: string;
  page: number;
  total: number;
  size: number;
  busy: boolean;
  onPage: (value: number) => void;
}
export function Pager({ label, page, total, size, busy, onPage }: PagerProps) {
  const pages = Math.max(1, Math.ceil(total / size));
  const first = Math.max(1, Math.min(page - 1, pages - 2));
  const numbers = Array.from(
    { length: Math.min(3, pages) },
    (_, i) => first + i,
  );
  const start = total ? (page - 1) * size + 1 : 0;
  return (
    <nav
      aria-label={label}
      aria-busy={busy}
      className="mt-3 flex flex-wrap items-center justify-center gap-2 border-t pt-3 text-sm sm:justify-between"
    >
      <span
        role="status"
        className="text-center text-xs font-medium tabular-nums text-stone-600"
      >
        {busy
          ? "Loading…"
          : total
            ? (start === total
                ? start
                : start + "–" + Math.min(page * size, total)) +
              " of " +
              total
            : "0 results"}
      </span>
      <div className="flex items-center gap-1">
        <Button
          aria-label={"Previous " + label}
          variant="ghost"
          size="icon"
          className="disabled:opacity-30"
          disabled={busy || page === 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft />
        </Button>
        {numbers.map((n) => (
          <Button
            key={n}
            size="icon"
            variant={n === page ? "default" : "ghost"}
            aria-label={label + " page " + n + " of " + pages}
            aria-current={n === page ? "page" : undefined}
            disabled={busy || n === page || !total}
            className="tabular-nums aria-[current=page]:opacity-100"
            onClick={() => onPage(n)}
          >
            {n}
          </Button>
        ))}
        <Button
          aria-label={"Next " + label}
          variant="ghost"
          size="icon"
          className="disabled:opacity-30"
          disabled={busy || page === pages}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}
