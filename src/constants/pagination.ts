export const PAGE_SIZE = {
  directory: 6,
  roster: 12,
  personal: 4,
  inspector: 20,
  inspectorRows: 6,
} as const;
export const FIRST_PAGES = { attendees: 1, waitlist: 1, personal: 1 } as const;
export const PAGINATION = { first: 1, maxLimit: 50, maxPage: 1000000 } as const;
