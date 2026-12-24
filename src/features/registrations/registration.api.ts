import { z } from "zod";
import { request } from "@/lib/http/client";
import { eventPath } from "../events/event.api";
import type { SignupResult, CancellationResult } from "./registration.types";
import type { registrationSchema } from "./registration.schema";
const registrations = (eventId: number) =>
  eventPath(eventId) + "/registrations";
export function joinEvent(
  id: number,
  input: z.input<typeof registrationSchema>,
) {
  return request<SignupResult>({
    method: "POST",
    path: registrations(id),
    expected: "REGISTRATION_CREATED",
    data: input,
    schema: z.object({
      registrationId: z.int().positive(),
      position: z.int().nonnegative(),
    }),
  });
}
export function cancelRegistration(id: number, guestId: number) {
  return request<CancellationResult>({
    method: "DELETE",
    path: registrations(id) + "/" + guestId,
    expected: "REGISTRATION_CANCELED",
    schema: z.object({
      promoted: z
        .object({ id: z.int().positive(), name: z.string() })
        .nullable(),
    }),
  });
}
