export const COVERS = [
  "Sunrise",
  "Vinyl",
  "Pottery",
  "Typography",
  "Astronomy",
  "Running",
] as const;
export const EVENT_LIMITS = { title: 90, capacity: 10000 } as const;
export const REFRESH_MS = { directory: 15000, roster: 10000 } as const;
export const DIRECTORY_SIZE = 6;
export const ROSTER_SIZE = 12;
export const PERSONAL_SIZE = 4;

export const PERIOD = { UPCOMING: "Upcoming", PAST: "Past" } as const;
export const SORT = { NEWEST: "Newest", SOONEST: "Soonest" } as const;
export const DEFAULT_FILTER = {
  period: PERIOD.UPCOMING,
  sort: SORT.NEWEST,
} as const;
export const FIRST_PAGES = { attendees: 1, waitlist: 1, personal: 1 } as const;
export const EVENTS_PATH = "/events";
export const eventPath = (id: number) => EVENTS_PATH + "/" + id;
