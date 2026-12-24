import { z } from "zod";
import { PAGINATION } from "@/constants/pagination";
const integer = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number);
export const pageNumber = integer.pipe(z.int().max(PAGINATION.maxPage));
export const pageLimit = integer.pipe(z.int().max(PAGINATION.maxLimit));
export function parseParams(request: Request) {
  const params = new URL(request.url).searchParams;
  return Object.fromEntries(
    [...params.keys()].map((key) => [
      key,
      params.getAll(key).length === 1 ? params.get(key) : null,
    ]),
  );
}
