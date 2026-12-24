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
  const pages = Math.ceil(total / size);
  if (pages < 2) return null;
  return (
    <nav
      aria-label={label}
      aria-busy={busy}
      className="mt-3 flex items-center justify-between gap-2 border-t pt-3 text-sm"
    >
      <Button
        aria-label={"Previous " + label}
        variant="secondary"
        size="icon"
        disabled={busy || page === 1}
        onClick={() => onPage(page - 1)}
      >
        <ChevronLeft />
      </Button>
      <span role="status">{busy ? "Loading…" : page + " / " + pages}</span>
      <Button
        aria-label={"Next " + label}
        variant="secondary"
        size="icon"
        disabled={busy || page === pages}
        onClick={() => onPage(page + 1)}
      >
        <ChevronRight />
      </Button>
    </nav>
  );
}
