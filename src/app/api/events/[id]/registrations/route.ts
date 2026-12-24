import { SUCCESS } from "@/lib/http/contract";
import { withSession } from "@/lib/session/browser";
import { register } from "@/features/registrations/server/registration.service";
import { body, respond, type Context } from "@/lib/http/server";
import { idSchema } from "@/lib/schemas";
export function POST(req: Request, { params }: Context) {
  return respond(SUCCESS.REGISTRATION_CREATED, async () => {
    const id = idSchema.parse((await params).id);
    const input = await body(req);
    return withSession(req, (hash) => register(id, hash, input));
  });
}
