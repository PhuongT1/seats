# Seats

A small event signup app with a first-in, first-out waitlist. Organizers set a capacity. Attendees can see where they stand and cancel their own registration.

[Written answers and selected work](ANSWERS.md) · [Design decisions](#design-decisions) · [AI usage](#ai-usage)

![Six sample events with dates, capacity and availability](docs/preview.png)

## Run

From the repository root, choose one option. Both start with six sample events and persist their data independently.

**Recommended for reviewers** — With Node.js 22.13+ or 24 LTS and npm on your machine, run this single command as a regular user. No separate install, database setup, Docker, API keys or environment files are needed. The first launch requires internet access. Tested on macOS with Node 22.23.1.

```sh
npm run dev
```

Open [127.0.0.1:3000](http://127.0.0.1:3000). The launcher installs locked dependencies automatically if needed, starts a private PostgreSQL 17 instance, generates Prisma Client, applies migrations and seeds an empty database. Keep npm install scripts enabled. Local data lives under the ignored data/local directory. Stop with Ctrl+C.

**Docker Compose** — For a production build and a separate PostgreSQL container, run the following instead.

```sh
docker compose up --build
```

Use the same URL. The app waits for database readiness before migration and seeding. The database has no published port. Its named volume survives `docker compose down`. The default credential is only for this local demo. Docker was unavailable on the development machine, so Compose verification is configured in CI and pending a run.

## Try it in a minute

1. Create an event with **one seat** and a future start time. Copy its link.
2. Register in a normal window. Open the link in a private window and use a different email. The second person sees **Waitlist #1**.
3. Cancel the first registration. In the private window the second person becomes **Confirmed** on the next refresh, within about ten seconds while visible. The change is committed immediately on the server.

Sample attendees belong to no real browser. Create your own registration to try cancellation. The cover picker is the optional extra. Distinct artwork makes events easier to recognize without adding uploads or external storage.

## Design decisions

**One ordered queue per event.** After locking the event row with PostgreSQL FOR UPDATE, a transaction inserts or deletes a registration and reads the resulting roster. The first N remaining IDs are confirmed. Position zero means confirmed and positive positions start at one. Deleting a confirmed entry moves the first waiting attendee across the boundary. Deleting a waiting entry only closes a gap. There is no stored position or promotion job to get out of sync.

**Ordering and contention.** FIFO follows the order accepted under the event lock, not browser timestamps. The (eventId, id) index supports ordered reads. A unique (eventId, email) constraint rejects duplicates even under contention. Writers for different events can proceed independently. Reading a full roster within each write transaction is a deliberate small-event trade-off. For larger events I would measure lock wait and query plans, paginate rosters and shorten the critical section.

**One Next.js application.** Server-rendered pages and REST handlers share the same TypeScript services. Client components handle forms, local dates and targeted refreshes. The UI uses Tailwind CSS and locally customized shadcn/ui components for buttons, inputs, dialogs, tabs and capacity indicators. Radix primitives provide keyboard navigation and focus management. The directory uses counts. Only a visible event page polls its roster. This keeps the demo easy to run and avoids maintaining a separate API deployment.

### Assumptions and limits

- Anyone can create or view events. Names are public. Emails are trimmed, lowercased, unique within an event and excluded from responses. Cancellation permits rejoining at the end.
- A random 30-day HttpOnly, SameSite cookie identifies a browser profile. The database stores its digest. Everyone sharing the profile can cancel its registrations. Clearing cookies or changing devices loses access. Email ownership is unverified.
- Times are entered and shown in the viewer's local timezone and stored as PostgreSQL timestamps with time zone. Registration and cancellation close when the event starts. Capacity is a whole number from 1 to 10,000.
- No organizer accounts, editing, notifications or cross-device recovery. Before public deployment I would prioritize verified email links, organizer permissions, abuse controls, HTTPS, managed secrets and retention limits. This submission is intended for local use.

## HTTP interface

| Method and path | Result |
| --- | --- |
| GET /api/events | Events ordered by start time with registration totals |
| POST /api/events | Create from title, startsAt (UTC ISO string), capacity and optional cover (0–5) |
| GET /api/events/:id | Event and ordered guests with mine and position |
| POST /api/events/:id/registrations | Register a name and email, returning registrationId and updated event |
| DELETE /api/events/:id/registrations/:registrationId | Cancel using the registering browser's cookie and return updated event |

Use JSON for POST requests. Validation errors return 400, unavailable resources return 404, and duplicate or closed registrations return 409.

## Verification

```sh
npm test
npm run typecheck
npm run build
```

The seven Vitest cases use schema validation and an isolated temporary PostgreSQL cluster. They cover invalid input, email normalization, concurrent duplicate attempts, 20 contenders for one seat, waitlist gaps and rejoining, cancellation scope and privacy, and the start-time cutoff. These tests target mistakes a happy-path form submission would miss.

The CI workflow also runs `node scripts/smoke.mjs` against a disposable Compose instance. This creates an event and checks real HTTP status codes, cookies, unauthorized cancellation and promotion. Browser checks during development covered a 375px viewport, a UTC server with different browser timezones, reload persistence and promotion across two sessions.

## AI usage

I used Codex for implementation, tests and documentation. Two decisions changed the direction of the initial AI proposal.

1. **Frontend and scope.** Codex first built a dependency-free JavaScript page. I compared that solution with the role description and asked for a React or Next.js interface that better reflected my frontend experience. The revised version uses Next.js, TypeScript and Tailwind. Keeping the REST routes in the same project preserved single-command startup.
2. **Database choice.** The first version serialized writes with SQLite. After comparing the exercise with the job's emphasis on PostgreSQL and transactions, I chose the proposed PostgreSQL revision. A row lock per event and a real database contention test make the concurrency decision explicit. Deriving positions also avoids the separate status updates suggested in the earlier design.

**What was checked.** I compared the proposed submission with the original PDF, especially the distinction between AI-generated changes and personal review. The automated and Chrome checks above were run by Codex. During the prototype, server tests passed despite a broken browser script. Opening the actual page exposed the error. The revised app was also checked through Chrome after the production build.

**Time.** Approximately 25 minutes of AI-assisted implementation, verification and documentation across two work sessions, excluding the gap between them and any subsequent personal review.
