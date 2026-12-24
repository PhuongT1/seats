# Seats API

The [contract](../src/constants/http.ts) owns statuses, stable codes and default messages. [Server helpers](../src/lib/http/server.ts) serialize responses. The [browser client](../src/lib/http/client.ts) uses a single [Axios instance](https://axios-http.com/docs/instance) with a 15 second timeout. It checks status, code and Zod payload together. [Browser services](../src/services) are the only callers of the shared HTTP client. SSR prefetch reads from backend services directly within the request. Query keys contain no credentials.

**Migration from the original prototype.** These five handlers now wrap successful results in data. A client reading the previous bare JSON must migrate together with the server. For a future published endpoint, keep the old contract available during a breaking migration.

| Method under /api | HTTP | Code | data |
| --- | --- | --- | --- |
| GET /events | 200 | EVENTS_LISTED | items and pagination |
| POST /events | 201 | EVENT_CREATED | id |
| GET /events/:id | 200 | EVENT_FOUND | Event, tab, total, guests and pagination |
| POST /events/:id/registrations | 201 | REGISTRATION_CREATED | registrationId and position |
| DELETE /events/:id/registrations/:registrationId | 200 | REGISTRATION_CANCELED | promoted, either null or an object with id and name |

**Breaking response change.** Read paging fields under `data.pagination` for all three lists. The directory uses `{ page, limit, nextPage }` and reads one extra item to avoid a count query. Rosters and explorer rows also include `total` and `totalPages` there. An empty numbered list reports page 1 of 1 with zero results. A null nextPage ends traversal. Request parameters remain flat.

The local explorer uses `GET /api/database/rows?event=2&page=2&limit=4` in embedded development only. It returns 200 `INSPECTOR_ROWS` with pagination and a page of rows (four by default) in registration order. Each row includes id, eventId, name, createdAt and position. Outside embedded development it returns 404 `INSPECTOR_DISABLED`.

For example, a 201 response with position 0 confirms a seat. Positive positions are one-based waitlist numbers.

```json
{"success":true,"code":"REGISTRATION_CREATED","data":{"registrationId":42,"position":0}}
```

A 409 response for a duplicate keeps the input editable.

```json
{"success":false,"code":"EMAIL_REGISTERED","message":"This email is already registered for this event."}
```

| HTTP | Codes | Caller action |
| --- | --- | --- |
| 400 | INVALID_INPUT, INVALID_JSON | Correct the request. Optional fields maps field names or form to messages. |
| 403 | ORIGIN_REJECTED | Submit from the app origin. |
| 404 | EVENT_NOT_FOUND, REGISTRATION_NOT_FOUND | Check the event and original browser session. |
| 409 | EMAIL_REGISTERED, REGISTRATION_CLOSED | Correct the email or close registration as indicated by code. |
| 413, 415 | BODY_TOO_LARGE, JSON_REQUIRED | POST application/json up to 4096 bytes. |
| 500 | INTERNAL_ERROR | Refresh and verify the prior result before retrying. |

Use RequestError.code for branching. NETWORK_ERROR, TIMEOUT and INVALID_RESPONSE are client outcomes. Canceled reads propagate cancellation. Never automatically replay writes after a lost response. A failed read following a successful mutation must preserve its confirmation. The browser stores a session cookie on signup. Cancellation checks both the event and the session. Responses use private, no-store caching.

## Directory filters

`GET /api/events?q=clay&days=30&period=Upcoming&sortBy=startsAt&order=asc&page=1&limit=4`

- Optional `q` matches part of a title case-insensitively. It accepts 1–90 characters after trimming. Percent signs and underscores are literal. Matching runs before ordering and paging. For a large catalog, measure the substring query before adding a trigram index.
- Optional `days` is either `7` or `30`. The server applies a rolling window in 24-hour units forward for Upcoming and backward for Past. Omit the field to show all dates within the selected period.
- In the browser, `/?page=2` means display two batches. The API returns only the requested page. SSR prefetches up to ten batches, stopping at the last page. Longer lists resume in the browser.

## Paging contract

The previous directory array moved to **data.items**. The detail response now contains a window of guests. Use **data.total** for attendance and capacity calculations. Clients relying on an unbounded array must migrate.

- `GET /api/events?period=Upcoming&sortBy=id&order=desc&page=1&limit=4` returns four summaries by default. Use `pagination.nextPage` with the same filters and limit until it is null. Pages beyond the end return an empty array.
- Allowed fields are `id` and `startsAt`. Allowed directions are `asc` and `desc`. The default is descending ID for Upcoming and descending start time for Past. Equal start times use ID in the same direction. Replace the old `sort=Newest` with `sortBy=id&order=desc` and `sort=Soonest` with `sortBy=startsAt&order=asc`. Legacy keys return 400 INVALID_INPUT.
- `GET /api/events/6?tab=attendees&page=2&limit=4` returns only the second page of confirmed attendees.
- `GET /api/events/6?tab=waitlist&page=1&limit=4` returns the first waiting guests in FIFO order.
- `GET /api/events/1?tab=attendees&q=mia&page=1&limit=4` matches public names across the selected tab before paging. The optional q is a trimmed, case-insensitive literal substring of 1–60 characters without control characters. Personal requests reject q. Search never reads email. Filtered requests rank registrations before matching names, so waitlist positions and event totals stay global. Only pagination.total counts matches. Ranking costs a scan of that event. Ordinary requests keep their indexed page path.
- `GET /api/events/6?tab=personal&page=1&limit=4` returns only this browser’s registrations, including their global waitlist positions. Without an ownership cookie the list is empty.

Omitting parameters selects attendees, page 1. The default limit is 4 for all lists. Read the effective page from `data.pagination.page` because out-of-range pages clamp to the last page. Use `data.pagination.total` for the selected tab’s pagination and `data.total` for all registrations including the waitlist. Only the selected page appears in `data.guests`. The old combined parameters (`attendees`, `waitlist`, `personal`, `personalLimit`) are rejected. Request each list independently when needed.

Page numbers must be integers from 1 to 1,000,000. Limits range from 1 to 50. Unknown keys, duplicates and invalid values return HTTP 400 with INVALID_INPUT. The old cursor parameter is no longer accepted. Clients should reset to page 1 on filter, sort or limit changes.
