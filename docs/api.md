# Seats API

The [contract](../src/lib/http/contract.ts) owns statuses, stable codes and default messages. [Server helpers](../src/lib/http/server.ts) serialize responses. The [browser client](../src/lib/http/client.ts) uses a single [Axios instance](https://axios-http.com/docs/instance) with a 15 second timeout. It checks status, code and Zod payload together. Server-rendered pages call the same services directly.

**Migration from the original prototype.** These five handlers now wrap successful results in data. A client reading the previous bare JSON must migrate together with the server. For a future published endpoint, keep the old contract available during a breaking migration.

| Method under /api | HTTP | Code | data |
| --- | --- | --- | --- |
| GET /events | 200 | EVENTS_LISTED | Event summaries |
| POST /events | 201 | EVENT_CREATED | id |
| GET /events/:id | 200 | EVENT_FOUND | Event and guests |
| POST /events/:id/registrations | 201 | REGISTRATION_CREATED | registrationId and position |
| DELETE /events/:id/registrations/:registrationId | 200 | REGISTRATION_CANCELED | promoted, either null or an object with id and name |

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
