import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { ZodError } from "zod";
import { AppError } from "./app-error";

export type Context = { params: Promise<{ id: string }> };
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
export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin &&
      (!URL.canParse(origin) ||
        new URL(origin).host !== request.headers.get("host")))
  )
    throw new AppError(403, "Cross-site request rejected.");
}
export async function body(request: Request) {
  checkOrigin(request);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new AppError(415, "Expected JSON.");
  if (Number(request.headers.get("content-length")) > 4096)
    throw new AppError(413, "Request too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new AppError(400, "Missing body.");
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 4096) {
      await reader.cancel();
      throw new AppError(413, "Request too large.");
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode()) as unknown;
  } catch {
    throw new AppError(400, "Invalid JSON.");
  }
}
export async function respond(fn: () => Promise<unknown>, status = 200) {
  const json = (result: unknown, code: number) =>
    Response.json(result, {
      status: code,
      headers: { "Cache-Control": "private, no-store" },
    });
  try {
    return json(await fn(), status);
  } catch (error) {
    if (error instanceof ZodError)
      return json({ error: error.issues[0].message }, 400);
    if (error instanceof AppError)
      return json({ error: error.message }, error.status);
    console.error(
      "Seats request failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return json({ error: "Unable to complete request. Try again." }, 500);
  }
}
