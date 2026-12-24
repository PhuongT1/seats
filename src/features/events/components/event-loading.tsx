import { RosterSkeleton } from "@/features/registrations/components/roster-skeleton";
export default function EventLoading() {
  return (
    <div
      role="status"
      aria-label="Loading event"
      className="motion-safe:animate-pulse"
    >
      <div className="mb-6 flex justify-between">
        <div className="h-5 w-24 rounded bg-stone-200" />
        <div className="h-5 w-24 rounded bg-stone-200" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.65fr_1fr] lg:gap-8">
        <div>
          <div className="aspect-[2.12] rounded-[24px] bg-stone-200" />
          <div className="mb-3 mt-6 h-[1.25em] w-4/5 rounded-lg bg-stone-200 text-4xl sm:text-5xl" />
          <div className="h-5 w-2/3 rounded bg-stone-200" />
        </div>
        <div className="panel p-6 sm:p-8 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="mb-7 h-11 rounded-lg bg-stone-100" />
          <div className="h-8 w-2/3 rounded bg-stone-200" />
          <div className="mt-1 h-5 w-4/5 rounded bg-stone-100" />
          <div className="mt-6 grid gap-5">
            {[1, 2].map((i) => (
              <div key={i}>
                <div className="mb-2 h-5 w-24 rounded bg-stone-100" />
                <div className="h-12 rounded-xl bg-stone-100" />
              </div>
            ))}
            <div className="h-[52px] rounded-full bg-stone-200" />
            <div className="h-4 w-3/4 rounded bg-stone-100" />
          </div>
        </div>
        <div className="panel p-5 sm:p-7">
          <div className="mb-4 h-9 w-2/5 rounded bg-stone-100" />
          <div className="mb-2 h-11 rounded-full bg-stone-100" />
          <RosterSkeleton />
          <div className="mt-3 flex items-center justify-between border-t pt-3">
            <div className="h-4 w-20 rounded bg-stone-100" />
            <div className="h-9 w-32 rounded-full bg-stone-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
