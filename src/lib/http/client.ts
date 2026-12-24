import { RequestError } from "./request-error";
import { type METHOD, CLIENT_ERROR } from "@/constants/http";
import axios from "axios";
import { z } from "zod";
import {
  HTTP_LIMITS,
  failures,
  successStatus,
  type FailureCode,
  type SuccessCode,
} from "@/constants/http";

const transport = axios.create({
  baseURL: "/api",
  timeout: HTTP_LIMITS.timeoutMs,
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
  method: (typeof METHOD)[keyof typeof METHOD];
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
        CLIENT_ERROR.INVALID_RESPONSE,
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
        CLIENT_ERROR.TIMEOUT,
        "Request timed out. Refresh to check the result before trying again.",
      );
    throw new RequestError(
      CLIENT_ERROR.NETWORK_ERROR,
      "Connection lost. Check your connection and refresh before retrying.",
    );
  }
}
