import { z } from "zod";
import { inspectorEnabled } from "@/features/database/access";
import { inspectRows } from "@/features/database/inspector";
import { FAILURE, SUCCESS } from "@/constants/http";
import { AppError } from "@/lib/app-error";
import { respond } from "@/lib/http/server";
import { idSchema } from "@/lib/schemas";

const input = z.strictObject({ event: idSchema, page: idSchema });
export function GET(request: Request) {
  return respond(SUCCESS.INSPECTOR_ROWS, async () => {
    if (!inspectorEnabled()) throw new AppError(FAILURE.INSPECTOR_DISABLED);
    const { event, page } = input.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const result = await inspectRows(event, page);
    if (!result) throw new AppError(FAILURE.EVENT_NOT_FOUND);
    return result;
  });
}
