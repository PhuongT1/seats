import { it, expect, vi } from "vitest";
import { body, respond } from "@/lib/http/server";
import { AppError } from "@/lib/app-error";
import { failures } from "@/lib/http/contract";

it.each([
  ["{", "application/json", "INVALID_JSON", 400],
  ["{}", "text/plain", "JSON_REQUIRED", 415],
  ["x".repeat(4097), "application/json", "BODY_TOO_LARGE", 413],
] as const)("rejects invalid request %#", async (data, type, code, status) => {
  const req = new Request("http://localhost/api/events", {
    method: "POST",
    body: data,
    headers: { "Content-Type": type },
  });
  const res = await respond("EVENT_CREATED", () => body(req));
  expect(res.status).toBe(status);
  expect(await res.json()).toMatchObject({ success: false, code });
});
it("refuses cross-site writes before parsing input", async () => {
  const req = new Request("http://localhost/api/events", {
    method: "POST",
    headers: { origin: "https://other.example", host: "localhost" },
  });
  await expect(body(req)).rejects.toMatchObject({
    status: 403,
    code: "ORIGIN_REJECTED",
  });
});
it("keeps stable codes for different conflicts", async () => {
  for (const code of ["EMAIL_REGISTERED", "REGISTRATION_CLOSED"] as const) {
    const res = await respond("REGISTRATION_CREATED", async () => {
      throw new AppError(code);
    });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      success: false,
      code,
      message: failures[code][1],
    });
  }
});
it("never sends internal exception details to the browser", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const res = await respond("EVENT_FOUND", async () => {
    throw Error("private fixture");
  });
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({
    success: false,
    code: "INTERNAL_ERROR",
    message: failures.INTERNAL_ERROR[1],
  });
  expect(JSON.stringify(log.mock.calls)).not.toContain("private fixture");
});
