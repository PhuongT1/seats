export default function DatabaseLoading() {
  return (
    <div
      role="status"
      aria-label="Loading database"
      className="space-y-7 motion-safe:animate-pulse"
    >
      <div className="h-6 w-24 rounded bg-stone-200" />
      <div className="h-28 w-2/3 rounded-xl bg-stone-200" />
      <div className="grid items-center gap-6 lg:grid-cols-[1fr_20%_1fr]">
        <div className="panel h-72" />
        <div className="h-px bg-stone-300" />
        <div className="panel h-80" />
      </div>
      <div className="panel h-80" />
    </div>
  );
}
