import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createEvent } from "@/services/events";
import { eventKeys } from "./event.queries";
import { PATHS } from "@/constants/events";

export function useCreateEvent(close: () => void) {
  const client = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationKey: eventKeys.create,
    mutationFn: createEvent,
    onSuccess: ({ id }) => {
      void client.invalidateQueries({ queryKey: eventKeys.directoryRoot });
      toast.success("Event created");
      router.push(PATHS.event(id));
      close();
    },
  });
}
