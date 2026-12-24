import { CardSkeletons } from "@/features/events/components/card-skeletons";
export default function Loading() {
  return (
    <>
      <div
        aria-hidden
        className="mb-8 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="h-[1.25em] w-[7em] max-w-full rounded-xl bg-stone-200 text-[clamp(2.25rem,4vw,3.25rem)]" />
        <div className="h-11 w-72 max-w-full rounded-full bg-stone-200" />
      </div>
      <CardSkeletons />
    </>
  );
}
