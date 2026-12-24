import { createEvent, listEvents } from "@/lib/events";
import { body, respond } from "@/lib/http";
export function GET() {
  return respond(listEvents);
}
export function POST(req: Request) {
  return respond(async () => createEvent(await body(req)), 201);
}
