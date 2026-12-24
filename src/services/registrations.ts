import { SUCCESS, METHOD } from "@/constants/http";
import { z } from "zod";
import { request } from "@/lib/http/client";
import { PATHS } from "@/constants/events";
import type {
  SignupResult,
  CancellationResult,
} from "@/features/registrations/registration.types";
import type { registrationSchema } from "@/features/registrations/registration.schema";

export function joinEvent(
  id: number,
  input: z.input<typeof registrationSchema>,
) {
  return request<SignupResult>({
    method: METHOD.POST,
    path: PATHS.registrations(id),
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
    path: PATHS.registrations(id) + "/" + guestId,
    expected: SUCCESS.REGISTRATION_CANCELED,
    schema: z.object({
      promoted: z
        .object({ id: z.int().positive(), name: z.string() })
        .nullable(),
    }),
  });
}
