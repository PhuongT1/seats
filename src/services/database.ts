import { z } from "zod";
import { PATHS } from "@/constants/events";
import { METHOD, SUCCESS } from "@/constants/http";
import { request } from "@/lib/http/client";
const positive = z.int().positive();
const result = z.object({
  current: positive,
  limit: positive,
  pages: positive,
  total: z.int().nonnegative(),
  rows: z.array(
    z.object({
      id: positive,
      eventId: positive,
      name: z.string(),
      createdAt: z.iso.datetime(),
      position: z.int().nonnegative(),
    }),
  ),
});
export type InspectorRows = z.output<typeof result>;
export function fetchRows(
  eventId: number,
  page: number,
  limit: number,
  signal: AbortSignal,
) {
  return request({
    method: METHOD.GET,
    path:
      PATHS.inspectorRows +
      "?event=" +
      eventId +
      "&page=" +
      page +
      "&limit=" +
      limit,
    signal,
    expected: SUCCESS.INSPECTOR_ROWS,
    schema: result,
  });
}
