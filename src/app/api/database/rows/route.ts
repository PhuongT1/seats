import { z } from "zod";
import { inspectorEnabled } from "@/features/database/access";
import { inspectRows } from "@/features/database/inspector";
import { FAILURE, SUCCESS } from "@/constants/http";
import { AppError } from "@/lib/app-error";
import { respond } from "@/lib/http/server";
import { PAGE_SIZE, PAGINATION } from "@/constants/pagination";
import { parseParams, pageNumber, pageLimit } from "@/lib/http/pagination";
import { idSchema } from "@/lib/schemas";

const input = z.strictObject({
  event: idSchema,
  page: pageNumber.default(PAGINATION.first),
  limit: pageLimit.default(PAGE_SIZE.inspectorRows),
});
export function GET(request: Request) {
  return respond(SUCCESS.INSPECTOR_ROWS, async () => {
    if (!inspectorEnabled()) throw new AppError(FAILURE.INSPECTOR_DISABLED);
    const { event, page, limit } = input.parse(parseParams(request));
    const result = await inspectRows(event, page, limit);
    if (!result) throw new AppError(FAILURE.EVENT_NOT_FOUND);
    return result;
  });
}
