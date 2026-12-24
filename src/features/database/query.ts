import { PAGE_SIZE } from "@/constants/pagination";
export function positive(value?: string) {
  if (!value || !/^[1-9]\d*$/.test(value)) return undefined;
  const n = Number(value);
  return Number.isSafeInteger(n) ? n : undefined;
}

export function pageWindow(
  total: number,
  requested: number,
  take: number = PAGE_SIZE.inspector,
) {
  const pages = Math.max(1, Math.ceil(total / take));
  const current = Math.min(pages, Math.max(1, requested));
  return { pages, current, skip: (current - 1) * take, take };
}
