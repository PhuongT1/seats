export const INSPECTOR_RELATIONS = [
  {
    parent: {
      table: "Event",
      column: "id",
      note: "Index (startsAt, id) · Capacity 1–10,000",
    },
    child: {
      table: "Registration",
      column: "eventId",
      note: "Unique (eventId, email) · Index (eventId, id) · ON DELETE CASCADE",
    },
  },
] as const;
