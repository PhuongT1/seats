import { z } from "zod";
import { PAGINATION } from "@/constants/pagination";

const positive = z.int().positive();
export const pageMetaSchema = z.object({
  page: positive,
  limit: positive.max(PAGINATION.maxLimit),
  nextPage: positive.nullable(),
});
export const countedPageSchema = pageMetaSchema
  .extend({ total: z.int().nonnegative(), totalPages: positive })
  .refine(
    (meta) =>
      meta.totalPages === Math.max(1, Math.ceil(meta.total / meta.limit)) &&
      meta.page <= meta.totalPages &&
      meta.nextPage ===
        (meta.page < meta.totalPages && meta.page < PAGINATION.maxPage
          ? meta.page + 1
          : null),
  );
export type PageMeta = z.output<typeof pageMetaSchema>;
export type CountedPage = z.output<typeof countedPageSchema>;
export function pageMeta(
  page: number,
  limit: number,
  hasMore: boolean,
): PageMeta {
  return {
    page,
    limit,
    nextPage: hasMore && page < PAGINATION.maxPage ? page + 1 : null,
  };
}
export function countedPage(
  page: number,
  limit: number,
  total: number,
): CountedPage {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { ...pageMeta(page, limit, page < totalPages), total, totalPages };
}
