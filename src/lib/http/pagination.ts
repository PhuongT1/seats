import { z } from "zod";
import { PAGINATION } from "@/constants/pagination";
const integer = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number);
export const pagingFields = {
  page: integer.pipe(z.int().max(PAGINATION.maxPage)).default(PAGINATION.first),
  limit: integer
    .pipe(z.int().max(PAGINATION.maxLimit))
    .default(PAGINATION.limit),
};
export function parseParams(request: Request) {
  const params = new URL(request.url).searchParams;
  return Object.fromEntries(
    [...params.keys()].map((key) => [
      key,
      params.getAll(key).length === 1 ? params.get(key) : null,
    ]),
  );
}
