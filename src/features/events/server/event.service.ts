import { AppError } from "@/lib/app-error";
import { FAILURE } from "@/lib/http/contract";
import { eventSchema } from "../event.schema";
import { directorySchema, rosterSchema } from "../paging";
import type { EventStore } from "./event.store";
import { eventStore } from "./event.postgres";

export function eventService(store: EventStore) {
  return {
    async listEvents(params: unknown = {}) {
      return store.list(directorySchema.parse(params));
    },
    async createEvent(input: unknown) {
      return store.create(eventSchema.parse(input));
    },
    async getEvent(id: number, owner: string | null, params: unknown = {}) {
      const event = await store.find(id, owner, rosterSchema.parse(params));
      if (!event) throw new AppError(FAILURE.EVENT_NOT_FOUND);
      return event;
    },
  };
}
export const { listEvents, createEvent, getEvent } = eventService(eventStore);
