import { listEvents } from "@/features/events/server/event.service";
import { Directory } from "@/features/events/components/directory";
export const dynamic = "force-dynamic";
export default async function Home() {
  return <Directory initial={await listEvents()} />;
}
