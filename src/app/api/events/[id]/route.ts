import { SUCCESS } from "@/lib/http/contract";
import { parseParams } from "@/features/events/paging";
import { owner } from "@/lib/session/browser";
import { getEvent } from "@/features/events/server/event.service";
import { respond, type Context } from "@/lib/http/server";
import { idSchema } from "@/lib/schemas";
export function GET(req: Request, { params }: Context) {
  return respond(SUCCESS.EVENT_FOUND, async () =>
    getEvent(
      idSchema.parse((await params).id),
      await owner(),
      parseParams(req),
    ),
  );
}
