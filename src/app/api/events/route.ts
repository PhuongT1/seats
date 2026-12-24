import { SUCCESS } from "@/lib/http/contract";
import {
  createEvent,
  listEvents,
} from "@/features/events/server/event.service";
import { parseParams } from "@/features/events/paging";
import { body, respond } from "@/lib/http/server";
export function GET(req: Request) {
  return respond(SUCCESS.EVENTS_LISTED, () => listEvents(parseParams(req)));
}
export function POST(req: Request) {
  return respond(SUCCESS.EVENT_CREATED, async () =>
    createEvent(await body(req)),
  );
}
