import { PAGINATION } from "@/constants/pagination";
export type PagePropsQuery = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export async function pageParams(input: PagePropsQuery["searchParams"]) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await input))
    if (value !== undefined)
      params.set(key, typeof value === "string" ? value : value[0]);
  return params;
}
export type ParamsReader = Pick<URLSearchParams, "get">;
export function pageNumber(value: string | null) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= PAGINATION.maxPage
    ? n
    : PAGINATION.first;
}
type Patch = Record<string, string | number | null | undefined>;
export function patchParams(source: URLSearchParams, patch: Patch) {
  const next = new URLSearchParams(source);
  for (const [key, value] of Object.entries(patch)) {
    if (value == null || value === "") next.delete(key);
    else next.set(key, String(value));
  }
  return next.toString() === source.toString() ? null : next;
}
// URL.search removes the separator when the last parameter disappears.
export function patchedUrl(href: string, patch: Patch) {
  const url = new URL(href);
  const next = patchParams(url.searchParams, patch);
  if (!next && !url.href.split("#")[0].endsWith("?")) return null;
  url.search = (next ?? url.searchParams).toString();
  return url.href === href ? null : url;
}
export const PARAMS_CHANGED = "seats:params-changed";
export function writeParams(
  patch: Patch,
  mode: "push" | "replace" = "replace",
) {
  const url = patchedUrl(window.location.href, patch);
  if (!url) return;
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(PARAMS_CHANGED));
}
