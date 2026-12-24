import { useRouter } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchRows, type InspectorRows } from "@/services/database";

export function useRows(eventId: number, initial: InspectorRows) {
  const router = useRouter();
  return useInfiniteQuery({
    queryKey: [
      "inspector",
      eventId,
      initial.pagination.page,
      initial.pagination.limit,
      initial.rows.map((row) => row.id),
      initial.pagination.total,
    ],
    initialPageParam: initial.pagination.page,
    initialData: { pages: [initial], pageParams: [initial.pagination.page] },
    staleTime: Infinity,
    retry: false,
    queryFn: async ({ pageParam, signal }) => {
      const page = await fetchRows(
        eventId,
        pageParam,
        initial.pagination.limit,
        signal,
      );
      if (
        page.pagination.total !== initial.pagination.total ||
        page.pagination.page !== pageParam
      ) {
        router.refresh();
        throw new Error("Registrations changed. Refreshing rows.");
      }
      return page;
    },
    getNextPageParam: (last) => last.pagination.nextPage,
    gcTime: 0,
  });
}
