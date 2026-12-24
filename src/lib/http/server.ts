import { FAILURE } from "@/constants/http";
import { ZodError } from "zod";
import { AppError } from "../app-error";
import {
  successStatus,
  failures,
  HTTP_LIMITS,
  type SuccessCode,
  type ApiFailure,
  type ApiSuccess,
} from "@/constants/http";
export type Context<T extends { id: string } = { id: string }> = {
  params: Promise<T>;
};
export type RegistrationContext = Context<{
  id: string;
  registrationId: string;
}>;
export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin &&
      (!URL.canParse(origin) ||
        new URL(origin).host !== request.headers.get("host")))
  )
    throw new AppError(FAILURE.ORIGIN_REJECTED);
}
export async function body(request: Request) {
  checkOrigin(request);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new AppError(FAILURE.JSON_REQUIRED);
  if (Number(request.headers.get("content-length")) > HTTP_LIMITS.maxBodyBytes)
    throw new AppError(FAILURE.BODY_TOO_LARGE);
  const reader = request.body?.getReader();
  if (!reader) throw new AppError(FAILURE.INVALID_JSON);
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > HTTP_LIMITS.maxBodyBytes) {
      await reader.cancel();
      throw new AppError(FAILURE.BODY_TOO_LARGE);
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode()) as unknown;
  } catch {
    throw new AppError(FAILURE.INVALID_JSON);
  }
}

function json<T>(payload: ApiSuccess<T> | ApiFailure, status: number) {
  return Response.json(payload, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function respond<T>(
  code: SuccessCode,
  operation: () => Promise<T>,
) {
  try {
    return json(
      { success: true, code, data: await operation() },
      successStatus[code],
    );
  } catch (error) {
    if (error instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of error.issues) {
        const key = String(issue.path[0] ?? "form");
        fields[key] ??=
          issue.code === "unrecognized_keys"
            ? "Unexpected fields."
            : issue.message;
      }
      const [status, message] = failures.INVALID_INPUT;
      return json(
        { success: false, code: FAILURE.INVALID_INPUT, message, fields },
        status,
      );
    }
    if (error instanceof AppError)
      return json(
        { success: false, code: error.code, message: error.message },
        error.status,
      );
    console.error(
      "Seats request failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    const [status, message] = failures.INTERNAL_ERROR;
    return json(
      { success: false, code: FAILURE.INTERNAL_ERROR, message },
      status,
    );
  }
}
