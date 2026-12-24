import {
  createEvent,
  listEvents,
} from "@/features/events/server/event.service";
import { body, respond } from "@/lib/http";
export function GET() {
  return respond(listEvents);
}
export function POST(req: Request) {
  return respond(async () => createEvent(await body(req)), 201);
}
