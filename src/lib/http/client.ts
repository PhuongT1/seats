import axios from "axios";
import { z } from "zod";
import {
  API_TIMEOUT_MS,
  failures,
  successStatus,
  type FailureCode,
  type SuccessCode,
} from "./contract";

type ClientCode =
  FailureCode | "NETWORK_ERROR" | "TIMEOUT" | "INVALID_RESPONSE";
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
const transport = axios.create({
  baseURL: "/api",
  timeout: API_TIMEOUT_MS,
  headers: { Accept: "application/json" },
  validateStatus: () => true,
  allowAbsoluteUrls: false,
});
const failure = z.object({
  success: z.literal(false),
  code: z.string(),
  message: z.string(),
  fields: z.record(z.string(), z.string()).optional(),
});
type RequestOptions<T> = {
  method: "GET" | "POST" | "DELETE";
  path: string;
  expected: SuccessCode;
  schema: z.ZodType<T>;
  data?: unknown;
  signal?: AbortSignal;
};

export async function request<T>({
  method,
  path,
  expected,
  schema,
  data,
  signal,
}: RequestOptions<T>): Promise<T> {
  try {
    const response = await transport.request<unknown>({
      method,
      url: path,
      data,
      signal,
    });
    const error = failure.safeParse(response.data);
    if (error.success && Object.hasOwn(failures, error.data.code)) {
      const code = error.data.code as FailureCode;
      const [status, message] = failures[code];
      if (response.status === status)
        throw new RequestError(code, message, status, error.data.fields);
    }
    const parsed = z
      .object({
        success: z.literal(true),
        code: z.literal(expected),
        data: schema,
      })
      .safeParse(response.data);
    if (response.status !== successStatus[expected] || !parsed.success)
      throw new RequestError(
        "INVALID_RESPONSE",
        "Unexpected response. Refresh the page and try again.",
        response.status,
      );
    return parsed.data.data;
  } catch (error) {
    if (error instanceof RequestError || axios.isCancel(error)) throw error;
    if (
      axios.isAxiosError(error) &&
      ["ECONNABORTED", "ETIMEDOUT"].includes(error.code ?? "")
    )
      throw new RequestError(
        "TIMEOUT",
        "Request timed out. Refresh to check the result before trying again.",
      );
    throw new RequestError(
      "NETWORK_ERROR",
      "Connection lost. Check your connection and refresh before retrying.",
    );
  }
}
export function errorText(error: unknown) {
  if (!(error instanceof RequestError))
    return "Unable to complete request. Try again.";
  return Object.values(error.fields ?? {})[0] ?? error.message;
}
