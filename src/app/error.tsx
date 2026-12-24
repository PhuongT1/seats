"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="panel grid justify-items-center gap-4 p-16">
      <h1 className="heading">Couldn’t load events</h1>
      <button className="primary" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
