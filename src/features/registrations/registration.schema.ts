import { GUEST_LIMITS } from "@/constants/registrations";
import { z } from "zod";
export const registrationSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(GUEST_LIMITS.name)
    .regex(/^[^\p{Cc}]+$/u, "Use a single line for your name."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(GUEST_LIMITS.email)
    .pipe(z.email("Enter a valid email address.")),
});
export type SignupInput = z.output<typeof registrationSchema>;
