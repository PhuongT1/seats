import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
export const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export async function token() {
  const value = (await cookies()).get("seats")?.value;
  return value && /^[a-f0-9]{64}$/.test(value) ? value : null;
}
export async function owner() {
  const value = await token();
  return value ? digest(value) : null;
}
export async function withSession(
  request: Request,
  write: (hash: string) => Promise<unknown>,
) {
  const current = await token();
  const key = current ?? randomBytes(32).toString("hex");
  const result = await write(digest(key));
  if (!current)
    (await cookies()).set("seats", key, {
      httpOnly: true,
      sameSite: "strict",
      secure: new URL(request.url).protocol === "https:",
      maxAge: 2592000,
      path: "/",
    });
  return result;
}
