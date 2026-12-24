import type { CLIENT_ERROR, FailureCode } from "@/constants/http";
type ClientCode =
  FailureCode | (typeof CLIENT_ERROR)[keyof typeof CLIENT_ERROR];
export class RequestError extends Error {
  constructor(
    readonly code: ClientCode,
    message: string,
    readonly status?: number,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}
export function errorText(error: unknown) {
  if (!(error instanceof RequestError))
    return "Unable to complete request. Try again.";
  return Object.values(error.fields ?? {})[0] ?? error.message;
}
