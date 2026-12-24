import { register } from "@/features/registrations/server/registration.service";
import { body, respond, withSession, type Context } from "@/lib/http";
import { idSchema } from "@/lib/schemas";
export function POST(req: Request, { params }: Context) {
  return respond(async () => {
    const id = idSchema.parse((await params).id);
    const input = await body(req);
    return withSession(req, (hash) => register(id, hash, input));
  }, 201);
}
