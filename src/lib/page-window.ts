import { PAGINATION } from "@/constants/pagination";

export function pageWindow(
  total: number,
  requested: number,
  take: number = PAGINATION.limit,
) {
  const pages = Math.max(1, Math.ceil(total / take));
  const current = Math.min(pages, Math.max(1, requested));
  return { pages, current, skip: (current - 1) * take, take };
}
