import { PAGE_SIZE } from "@/constants/pagination";
export function CardSkeletons() {
  return (
    <div
      role="status"
      aria-label="Loading events"
      className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 motion-safe:animate-pulse"
    >
      {Array.from({ length: PAGE_SIZE.directory }, (_, i) => (
        <div className="panel overflow-hidden" key={i}>
          <div className="aspect-[1.94] bg-stone-200" />
          <div className="p-5 sm:p-6">
            <div className="mb-2 h-[1.797rem] w-2/3 rounded-lg bg-stone-200" />
            <div className="h-5 w-1/2 rounded-lg bg-stone-100" />
            <div className="mt-6 flex h-6 justify-between">
              <div className="w-24 rounded-lg bg-stone-100" />
              <div className="w-20 rounded-full bg-stone-100" />
            </div>
            <div className="mt-3 h-1.5 rounded bg-stone-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
