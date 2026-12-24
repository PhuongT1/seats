import { CardSkeletons } from "@/features/events/components/card-skeletons";
export default function Loading() {
  return (
    <>
      <div
        aria-hidden
        className="mb-5 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="h-[1.25em] w-[6.6em] max-w-full rounded-xl bg-stone-200 text-[clamp(1.3125rem,6.7vw,3.25rem)]" />
        <div className="h-11 w-28 sm:w-36 max-w-full rounded-full bg-stone-200" />
      </div>
      <div
        aria-hidden
        className="mb-5 h-11 max-md:h-36 w-full rounded-full bg-stone-200"
      />
      <CardSkeletons />
    </>
  );
}
