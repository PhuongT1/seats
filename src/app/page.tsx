import { listEvents } from "@/lib/events";
import { Directory } from "@/components/directory";
export const dynamic = "force-dynamic";
export default async function Home() {
  return <Directory events={await listEvents()} now={Date.now()} />;
}
