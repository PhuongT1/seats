# Seats

Create an event, share its page and let people join in order. The first person waiting automatically gets the next available seat.

## Run locally

Use Node.js 22.13+ or 24 LTS with npm. From the repository root run

```sh
npm run dev
```

Open [127.0.0.1:3000](http://127.0.0.1:3000). No install, credentials or external services are needed. Node 22 may print an experimental SQLite warning. Set PORT to use another port. The server listens on loopback, so copied links work on the same machine.

The first start creates an ignored SQLite file at `data/seats.sqlite` and a sample hike with four attendees. Restarting preserves changes. The sample attendees have no browser owner.

## Try the queue

1. Create a future event with one seat.
2. Register two different emails. The second person sees waitlist position #1.
3. Cancel the first registration and confirm. The second person moves to Attendees. Try a separate private window to verify that another browser cannot cancel either registration. Other open pages refresh every ten seconds.

## Decisions and assumptions

- A small Node HTTP server, browser JavaScript and built-in SQLite keep the app runnable offline. This targets small, single-host events. Synchronous writes and reading the entire roster would limit throughput at scale.
- Each signup gets an increasing ID. In ID order, the first N active rows hold the N seats. The rest have one-based waitlist positions. Cancellation deletes one row. No background job or second status write can leave the queue half updated. A SQLite immediate transaction serializes writes and reads back the resulting roster before commit.
- Anyone can create and view events. Display names are public. Emails are trimmed, lowercased and unique within each event. Canceling allows a fresh signup at the back of the queue. Email addresses are neither verified nor returned by the API.
- A random HttpOnly, SameSite cookie identifies the registering browser for 30 days. The database stores a digest. Several people can register in one browser and anyone sharing that profile can cancel those entries. Clearing cookies loses that ability.
- Capacity is an integer from 1 to 10,000. Dates are entered and displayed in browser local time and stored as UTC epoch milliseconds. Signups and cancellations close at the start time.

## Verification

Run `npm test`. It checks browser script syntax and runs five isolated tests using in-memory databases. The tests cover FIFO and rejoining, duplicate signup, cancellation ownership, input and cutoff rules, and concurrent HTTP requests for the last seat. These cases can give someone the wrong seat or expose someone else's registration even when a normal signup looks correct.

A separate Chrome smoke check exercised the seeded page, a 375px viewport, event creation, two signups, cancellation and promotion. That browser check is outside the npm test command.

## Limits and next steps

This is a local demo. For public use I would start with verified email links for cancellation across devices, organizer access controls, HTTPS with secure cookies, rate limits and a retention policy for email data. There are no email notifications or event edits.

## AI usage and time

Codex assisted with planning, implementation, testing and documentation. Approximate time from repository setup to local verification and write-up was 10 minutes with AI assistance, excluding personal review.

- The initial AI plan called for Next.js, Prisma, PostgreSQL and Docker. Docker was unavailable locally and the demo only needed one ordered queue. The implementation switched to built-in SQLite and plain browser JavaScript to keep startup to one command.
- The generated server startup guard assumed a script filename was always available. Importing the app from a stdin browser harness threw before a test could run. The guard now checks for a filename first, so the harness can start an isolated in-memory server.
- A generated change to the promotion message escaped a template literal incorrectly. All five server tests passed, but Chrome reported a syntax error and the page stayed empty. The message was rewritten, a browser script syntax check was added to npm test, and the full signup and cancellation path was repeated in Chrome.

[Written answers and project experience](ANSWERS.md)
