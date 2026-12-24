import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createEvent } from "@/services/events";
import { eventKeys } from "./event.queries";
import { eventPath } from "./event.constants";

export function useCreateEvent(close: () => void) {
  const client = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationKey: eventKeys.create,
    mutationFn: createEvent,
    onSuccess: ({ id }) => {
      void client.invalidateQueries({ queryKey: eventKeys.directoryRoot });
      router.push(eventPath(id));
      close();
    },
  });
}
