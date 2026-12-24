import { SUCCESS, METHOD } from "@/lib/http/contract";
import { z } from "zod";
import { request } from "@/lib/http/client";
import { eventPath } from "@/features/events/event.constants";
import type {
  SignupResult,
  CancellationResult,
} from "@/features/registrations/registration.types";
import type { registrationSchema } from "@/features/registrations/registration.schema";
const registrations = (eventId: number) =>
  eventPath(eventId) + "/registrations";
export function joinEvent(
  id: number,
  input: z.input<typeof registrationSchema>,
) {
  return request<SignupResult>({
    method: METHOD.POST,
    path: registrations(id),
    expected: SUCCESS.REGISTRATION_CREATED,
    data: input,
    schema: z.object({
      registrationId: z.int().positive(),
      position: z.int().nonnegative(),
    }),
  });
}
export function cancelRegistration(id: number, guestId: number) {
  return request<CancellationResult>({
    method: METHOD.DELETE,
    path: registrations(id) + "/" + guestId,
    expected: SUCCESS.REGISTRATION_CANCELED,
    schema: z.object({
      promoted: z
        .object({ id: z.int().positive(), name: z.string() })
        .nullable(),
    }),
  });
}
