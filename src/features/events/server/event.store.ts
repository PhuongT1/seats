import type { z } from "zod";
import type { eventSchema } from "../event.schema";
import type { DirectoryPage, RosterPage } from "../event.types";
import type { directorySchema, RosterQuery } from "../paging";
export interface EventStore {
  list(filter: z.output<typeof directorySchema>): Promise<DirectoryPage>;
  create(data: z.output<typeof eventSchema>): Promise<{ id: number }>;
  find(
    id: number,
    owner: string | null,
    params: RosterQuery,
  ): Promise<RosterPage | null>;
}
