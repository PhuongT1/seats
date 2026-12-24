import { z } from "zod";
export const registrationSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter your name").max(60),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});
