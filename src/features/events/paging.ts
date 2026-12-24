import { FIRST_PAGES } from "@/constants/pagination";
import { PERIOD, SORT, DEFAULT_FILTER } from "@/constants/events";
import { z } from "zod";
const positive = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.int().max(2147483647));
export const directorySchema = z.strictObject({
  period: z.enum(PERIOD).default(DEFAULT_FILTER.period),
  sort: z.enum(SORT).default(DEFAULT_FILTER.sort),
  cursor: positive.optional(),
});
export type DirectoryFilter = Omit<z.output<typeof directorySchema>, "cursor">;
export const rosterSchema = z.strictObject({
  attendees: positive.default(FIRST_PAGES.attendees),
  waitlist: positive.default(FIRST_PAGES.waitlist),
  personal: positive.default(FIRST_PAGES.personal),
});
export type RosterPages = z.output<typeof rosterSchema>;
export function parseParams(request: Request) {
  const params = new URL(request.url).searchParams;
  return Object.fromEntries(
    [...params.keys()].map((key) => [
      key,
      params.getAll(key).length === 1 ? params.get(key) : null,
    ]),
  );
}
export function pageStart(count: number, page: number, size: number) {
  return Math.max(0, Math.min(Math.ceil(count / size), page) - 1) * size;
}
