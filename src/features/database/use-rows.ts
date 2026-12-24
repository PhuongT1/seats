import { useRouter } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchRows, type InspectorRows } from "@/services/database";

export function useRows(eventId: number, initial: InspectorRows) {
  const router = useRouter();
  return useInfiniteQuery({
    queryKey: [
      "inspector",
      eventId,
      initial.current,
      initial.limit,
      initial.rows.map((row) => row.id),
      initial.total,
    ],
    initialPageParam: initial.current,
    initialData: { pages: [initial], pageParams: [initial.current] },
    staleTime: Infinity,
    retry: false,
    queryFn: async ({ pageParam, signal }) => {
      const page = await fetchRows(eventId, pageParam, initial.limit, signal);
      if (page.total !== initial.total || page.current !== pageParam) {
        router.refresh();
        throw new Error("Registrations changed. Refreshing rows.");
      }
      return page;
    },
    getNextPageParam: (last) =>
      last.current < last.pages ? last.current + 1 : null,
    gcTime: 0,
  });
}
