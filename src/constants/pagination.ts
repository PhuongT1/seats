export const PAGINATION = {
  first: 1,
  limit: 4,
  maxLimit: 50,
  maxPage: 1000000,
} as const;
export const FIRST_PAGES = {
  attendees: PAGINATION.first,
  waitlist: PAGINATION.first,
  personal: PAGINATION.first,
} as const;
