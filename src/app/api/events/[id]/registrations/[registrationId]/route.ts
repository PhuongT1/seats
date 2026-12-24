import { AppError } from "@/lib/app-error";
import { cancel } from "@/features/registrations/server/registration.service";
import { checkOrigin, owner, respond } from "@/lib/http";
import { idSchema } from "@/lib/schemas";
export function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string; registrationId: string }> },
) {
  return respond(async () => {
    checkOrigin(req);
    const hash = await owner();
    if (!hash)
      throw new AppError(404, "Registration unavailable in this browser.");
    const { id, registrationId } = await params;
    return cancel(idSchema.parse(id), idSchema.parse(registrationId), hash);
  });
}
