import {
  createEvent,
  listEvents,
} from "@/features/events/server/event.service";
import { body, respond } from "@/lib/http/server";
export function GET() {
  return respond("EVENTS_LISTED", listEvents);
}
export function POST(req: Request) {
  return respond("EVENT_CREATED", async () => createEvent(await body(req)));
}
