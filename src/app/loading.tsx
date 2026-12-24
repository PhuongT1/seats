export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading events"
      className="grid animate-pulse gap-6 md:grid-cols-3"
    >
      {[1, 2, 3].map((id) => (
        <div key={id} className="h-72 rounded-3xl bg-stone-200" />
      ))}
    </div>
  );
}
