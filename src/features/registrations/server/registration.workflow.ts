import { AppError } from "@/lib/app-error";
import { FAILURE } from "@/lib/http/contract";
import { registrationSchema, type SignupInput } from "../registration.schema";
import type { SignupResult, CancellationResult } from "../registration.types";
import { waitlistPosition } from "../domain/queue";

/** All operations on this queue must run under the same event lock. */
export interface LockedQueue {
  startsAt: Date;
  capacity: number;
  append(input: SignupInput, ownerHash: string): Promise<number | null>;
  countBefore(id: number): Promise<number>;
  removeOwned(id: number, ownerHash: string): Promise<boolean>;
  lastSeat(): Promise<CancellationResult["promoted"]>;
}
export type WithQueue = <T>(
  eventId: number,
  run: (queue: LockedQueue | null) => Promise<T>,
) => Promise<T>;

export function registrationWorkflow(
  withQueue: WithQueue,
  clock: () => number = Date.now,
) {
  function change<T>(eventId: number, run: (queue: LockedQueue) => Promise<T>) {
    return withQueue(eventId, async (queue) => {
      if (!queue) throw new AppError(FAILURE.EVENT_NOT_FOUND);
      if (queue.startsAt.getTime() <= clock())
        throw new AppError(FAILURE.REGISTRATION_CLOSED);
      return run(queue);
    });
  }
  async function register(
    eventId: number,
    ownerHash: string,
    input: unknown,
  ): Promise<SignupResult> {
    const data = registrationSchema.parse(input);
    return change(eventId, async (queue) => {
      const registrationId = await queue.append(data, ownerHash);
      if (registrationId === null) throw new AppError(FAILURE.EMAIL_REGISTERED);
      const ahead = await queue.countBefore(registrationId);
      return {
        registrationId,
        position: waitlistPosition(ahead, queue.capacity),
      };
    });
  }
  function cancel(
    eventId: number,
    id: number,
    ownerHash: string,
  ): Promise<CancellationResult> {
    return change(eventId, async (queue) => {
      if (!(await queue.removeOwned(id, ownerHash)))
        throw new AppError(FAILURE.REGISTRATION_NOT_FOUND);
      // A new occupant crossed the boundary only if they were behind the removed row.
      const lastSeat = await queue.lastSeat();
      return { promoted: lastSeat && lastSeat.id > id ? lastSeat : null };
    });
  }
  return { register, cancel };
}
