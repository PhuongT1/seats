import { owner } from "@/lib/session/browser";
import { AppError } from "@/lib/app-error";
import { cancel } from "@/features/registrations/server/registration.service";
import { checkOrigin, respond } from "@/lib/http/server";
import { idSchema } from "@/lib/schemas";
export function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; registrationId: string }> },
) {
  return respond("REGISTRATION_CANCELED", async () => {
    checkOrigin(req);
    const hash = await owner();
    if (!hash) throw new AppError("REGISTRATION_NOT_FOUND");
    const { id, registrationId } = await params;
    return cancel(idSchema.parse(id), idSchema.parse(registrationId), hash);
  });
}
