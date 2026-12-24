import { useMutation, useQueryClient } from "@tanstack/react-query";
import { eventKeys } from "../events/event.queries";
import { joinEvent, cancelRegistration } from "@/services/registrations";
import type { SignupInput } from "./registration.schema";
import { ACTION } from "@/constants/registrations";

export function useRegistrationMutations(id: number) {
  const client = useQueryClient();
  const root = eventKeys.registrations(id);
  const roster = eventKeys.rosterRoot(id);
  const lifecycle = {
    onMutate: () => client.cancelQueries({ queryKey: roster }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: eventKeys.directoryRoot });
      // The active page gets one explicit refresh so its failure can be reported separately.
      void client.invalidateQueries({ queryKey: roster, refetchType: "none" });
      client.removeQueries({
        queryKey: roster,
        predicate: (q) => q.getObserversCount() === 0,
      });
    },
  };
  const join = useMutation({
    ...lifecycle,
    mutationKey: [...root, ACTION.JOIN],
    mutationFn: (input: SignupInput) => joinEvent(id, input),
  });
  const cancel = useMutation({
    ...lifecycle,
    mutationKey: [...root, ACTION.CANCEL],
    mutationFn: (guestId: number) => cancelRegistration(id, guestId),
  });
  const pending = join.isPending
    ? ACTION.JOIN
    : cancel.isPending
      ? ACTION.CANCEL
      : null;
  return { join, cancel, pending };
}
