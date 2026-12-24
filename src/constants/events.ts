export const COVERS = [
  "Sunrise",
  "Vinyl",
  "Pottery",
  "Typography",
  "Astronomy",
  "Running",
] as const;
export const EVENT_LIMITS = { title: 90, capacity: 10000 } as const;
export const REFRESH_MS = { directory: 15000, rosterStale: 30000 } as const;

export const PERIOD = { UPCOMING: "Upcoming", PAST: "Past" } as const;
export const SORT = { NEWEST: "Newest", SOONEST: "Soonest" } as const;
export const DEFAULT_FILTER = {
  period: PERIOD.UPCOMING,
  sort: SORT.NEWEST,
} as const;
export const PATHS = {
  home: "/",
  database: "/database",
  inspectorRows: "/database/rows",
  events: "/events",
  event: (id: number) => PATHS.events + "/" + id,
  registrations: (id: number) => PATHS.event(id) + "/registrations",
} as const;
export const ROSTER_TAB = {
  ATTENDEES: "attendees",
  WAITLIST: "waitlist",
  PERSONAL: "personal",
} as const;
