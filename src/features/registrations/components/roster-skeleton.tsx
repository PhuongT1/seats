import { PAGINATION } from "@/constants/pagination";

export function RosterSkeleton({ rows = PAGINATION.limit }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading roster"
      className="grid gap-x-4 motion-safe:animate-pulse sm:grid-cols-2"
    >
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} aria-hidden className="flex items-center gap-3 py-2.5">
          <div className="size-10 shrink-0 rounded-full bg-stone-200" />
          <div className="h-4 w-28 max-w-[60%] rounded bg-stone-100" />
        </div>
      ))}
    </div>
  );
}
