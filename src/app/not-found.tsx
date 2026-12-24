import { Button } from "@/components/ui/button";
import Link from "next/link";
export default function NotFound() {
  return (
    <div className="panel grid justify-items-center gap-4 p-16">
      <h1 className="heading">Event not found</h1>
      <Button asChild>
        <Link href="/">Browse events</Link>
      </Button>
    </div>
  );
}
