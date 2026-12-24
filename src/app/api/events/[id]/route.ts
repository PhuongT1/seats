import { getEvent } from "@/features/events/server/event.service";
import { owner, respond, type Context } from "@/lib/http";
import { idSchema } from "@/lib/schemas";
export function GET(_: Request, { params }: Context) {
  return respond(async () =>
    getEvent(idSchema.parse((await params).id), await owner()),
  );
}
