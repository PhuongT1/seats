"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="panel grid justify-items-center gap-4 p-16">
      <h1 className="heading">Couldn’t load events</h1>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
