# Seats

A small event signup app with a first-in, first-out waitlist. Organizers set a capacity. Attendees can see where they stand and cancel their own registration.

[Written answers and selected work](ANSWERS.md) · [Database diagram](#database-diagram) · [Design decisions](#design-decisions) · [AI usage](#ai-usage)

[Requirement checklist](docs/assessment.md)

![First four sample events with dates, capacity and availability](docs/preview.png)

## Run

From the repository root, choose one option. Both start with nine upcoming events and one past event and persist their data independently.

**Recommended for reviewers** — With Node.js 22.13+ or 24 LTS and npm on your machine, run this single command as a regular user. No separate install, database setup, Docker, API keys or environment files are needed. The first launch requires internet access. Tested on macOS with Node 22.23.1.

```sh
npm run dev
```

Open [127.0.0.1:3000](http://127.0.0.1:3000). The launcher installs locked dependencies automatically if needed, starts a private PostgreSQL 17 instance, generates Prisma Client, applies migrations and seeds an empty database. Keep npm install scripts enabled. Local data lives under the ignored data/local directory. Stop with Ctrl+C.

**Inspect the data** — Click **Database** in the header or visit [/database](http://127.0.0.1:3000/database) on the port printed by Next.js. The read-only explorer shows live column types, keys and related rows. Select an event and click **View rows** to refresh it after a signup or cancellation. No database client or credentials are required. [Preview the explorer](docs/database.png).

**Docker Compose** — For a production build and a separate PostgreSQL container, run the following instead.

```sh
docker compose up --build
```

Use the same URL. The app waits for database readiness before migration and seeding. The database has no published port. Its named volume survives `docker compose down`. The default credential is only for this local demo. Docker was unavailable on the development machine, so Compose verification is configured in CI and pending a run.

[Create dialog on desktop](docs/create-event.png) · [Pending cancellation on mobile](docs/cancel-loading.png) · [Validation](docs/form-errors.png) · [Roster paging](docs/roster-page.png)

## Try it in a minute

1. On Events, select **Create event**. Set capacity to **one seat** and pick a future time. Copy its link.
2. Register in a normal window. Open the link in a private window and use a different email. The second person sees **Waitlist #1**.
3. Cancel the first registration. Reload the private window to see the second person marked **Confirmed**. The change is committed immediately on the server.

**Check the archive.** Open [Past](docs/past.png) to find Sunset Sketch Club. An event moves there when the server clock reaches its start time. There is no end time in the brief. The attendee list stays visible while signup and cancellation close. Existing embedded databases containing the original Sunrise Hiking Club seed gain any missing archive and second-page examples on the next startup.

Sample attendees belong to no real browser. Create your own registration to try cancellation. The cover picker is the optional extra. Distinct artwork makes events easier to recognize without adding uploads or external storage.

## Database diagram

```mermaid
erDiagram
    Event ||--o{ Registration : receives
    Event {
        int id PK
        varchar title
        timestamptz startsAt
        int capacity
        int cover
    }
    Registration {
        int id PK
        int eventId FK
        varchar name
        varchar email
        char ownerHash
        timestamptz createdAt
    }
```

Each registration points to exactly one event through `Registration.eventId → Event.id`. An event may have zero or more registrations. PostgreSQL enforces a composite unique constraint on `(eventId, email)`, indexes the queue by `(eventId, id)` and cascades deletion of a parent event. The app exposes no event deletion endpoint. Prisma also maintains its own migration history.

**Walkthrough.** On a fresh installation, select Vinyl Listening Night. Its capacity is 8 and there are 10 active rows. In ascending registration ID order, rows 1–8 are confirmed, row 9 is waiting at #1 and row 10 at #2. Position is calculated from row order, never by subtracting IDs. A cancellation removes a row. Use a new one-seat event to see this happen with registrations you own.

The explorer runs only in embedded development mode. It reads a consistent snapshot and lists four events per page. Load more appends four registration rows at a time. Column names are visible, but email and session digest values are never fetched for display. [Prisma schema](prisma/schema.prisma) · [SQL constraints and indexes](prisma/migrations/20261224000000_init/migration.sql).

### Optional external database

The default launcher generates credentials locally and passes DATABASE_URL to child processes. It stores the PostgreSQL cluster in `data/local/pg17` and the private key file in `data/local/key`. Never share this directory or a database URL.

For a dedicated, already migrated PostgreSQL instance, copy [.env.example](.env.example) to `.env.local`, set DATABASE_MODE=external and provide DATABASE_URL locally. The dev launcher skips migrations, seeding and the explorer in this mode. Normal app operations still write to that database. Tests always use an isolated cluster.

## Design decisions

**One ordered queue per event.** After locking the event row with PostgreSQL FOR UPDATE, a transaction inserts or deletes a registration and determines only the affected position or promotion. The first N remaining IDs are confirmed. Position zero means confirmed and positive positions start at one. Deleting a confirmed entry moves the first waiting attendee across the boundary. Deleting a waiting entry only closes a gap. There is no stored position or promotion job to get out of sync.

**Ordering and contention.** FIFO follows the order accepted under the event lock, not browser timestamps. The (eventId, id) index supports ordered reads. A unique (eventId, email) constraint rejects duplicates even under contention. Writers for different events can proceed independently. The client reloads the roster after the write commits. For larger events I would measure lock waits, deep offsets and the cost of ranking personal registrations before choosing further indexes.

**One Next.js application.** Server-rendered pages and REST handlers share the same TypeScript services. Client components handle forms, local dates and targeted refreshes. The UI uses Tailwind CSS and locally customized shadcn/ui components for buttons, inputs, dialogs, tabs and capacity indicators. Radix primitives provide keyboard navigation and focus management. There is no background polling. On refocus, React Query refreshes stale views (15 seconds for the directory, 30 seconds for rosters). Reload to see updates from other sessions immediately. This keeps the demo easy to run and avoids maintaining a separate API deployment.

### Source layout

- [App routes](src/app) handle rendering, request parsing and HTTP responses.
- [Events](src/features/events) owns event creation, discovery, detail views and shared capacity components.
- [Registrations](src/features/registrations) owns signup, cancellation, locking and the queue rule used by both the roster and the inspector.
- [Database explorer](src/features/database) contains the local schema and row views. [Shared UI](src/components/ui) contains reusable shadcn/ui primitives.

### Assumptions and limits

- Anyone can create or view events. Names are public. Emails are trimmed, lowercased, unique within an event and excluded from responses. Cancellation permits rejoining at the end.
- A random 30-day HttpOnly, SameSite cookie identifies a browser profile. The database stores its digest. Everyone sharing the profile can cancel its registrations. Clearing cookies or changing devices loses access. Email ownership is unverified.
- Times are entered and shown in the viewer's local timezone and stored as PostgreSQL timestamps with time zone. Registration and cancellation close when the event starts. Capacity is a whole number from 1 to 10,000.
- No organizer accounts, editing, email notifications or cross-device recovery. Before public deployment I would prioritize verified email links, organizer permissions, abuse controls, HTTPS, managed secrets and retention limits. This submission is intended for local use.

### Lists and validation

**Search and navigation.** Press Enter or use the search icon to apply a trimmed title. Try `/?q=Clay`, reload, then clear the search. The address keeps other filters and drops the question mark when no parameters remain. Back restores prior searches. Repeating a search does not create a history entry. During a title change the previous cards remain visible but inactive while the new results load.

**Find a guest.** Open Sunrise Hiking Club and search for Mia. The name filter covers every page in the selected tab. Switch tabs to look for the same name in the other list. The number beside each tab always reflects its full size. The footer counts matches and waitlist numbers retain their original positions. Clear the search to reset both lists to page one. Copy link shares the event without the search term.

**Forms.** Enter submits the active form. Clear form discards a draft locally. Cancel registration requires confirmation and only applies to an existing booking owned by this browser before the event starts. Pending submissions lock conflicting actions.

**Search engines.** Local runs need no configuration. For public hosting, set `SITE_URL` to the trusted public origin before building and at runtime. Event metadata uses the event title and a canonical URL without roster parameters. Filtered directory requests and runs without a public origin use noindex.

**Discovery.** Upcoming defaults to Newest (descending event ID, a proxy for insertion order). Newest sends `sortBy=id&order=desc`. Soonest sends `sortBy=startsAt&order=asc` and breaks ties by ID. Past shows the most recent start first. Each request reads one extra record to decide whether to show Load more. The UI requests four cards per page. The API accepts a limit from 1 to 50. Choose **Load more** for the second page. Further pages load on scroll or by button. On a fresh database you should see 4, then 8, then all 9 upcoming events. The button disappears once the server returns a null `pagination.nextPage`. React Query Devtools is available in the development footer. React Query keeps the loaded pages together under the active search, date range, period and sort.

**Finding an event.** Enter a title or part of one and press Enter or the magnifier. Choose a rolling 7- or 30-day window for upcoming or past events. Filters apply before pagination. Clear filters removes the title and time window while keeping the selected period and sort.

**Returning to a list.** Try [the first two batches in chronological order](http://127.0.0.1:3000/?sort=Soonest&page=2). Open a card and use Back. The URL records how many batches to display, so a reload can reconstruct the list without a persistent cache. Event details remember the selected roster and its page independently. Refreshing a URL reads current database rows, so results can change if someone registers or a start time passes.

**Data flow.** Offset paging supports direct page access. Very deep offsets can be expensive, and new events can shift page boundaries. The UI deduplicates by event ID. The directory and event page prefetch into a request-local QueryClient and hydrate React Query in the browser. Server reads call the backend services in process. Browser reads and writes use [frontend services](src/services) through query and mutation hooks. The tests check that hydration avoids an immediate second API read and that two browser sessions cannot share ownership data.

**Rosters.** Public tabs show four people per page. This browser’s registrations have a separate four-row page so cancellation remains available outside the visible roster. Each page and its totals come from one repeatable-read snapshot. The server preloads attendees and, for returning browsers with an ownership cookie, the personal panel. The first visit to Waitlist loads it separately. Each tab remembers its own page. Queue positions use the global rank before filtering by browser. The count includes all pages. A later cancellation can move people between pages.

**Find a guest.** Open Sunrise Hiking Club and search for Mia. The name filter covers every page in the selected tab. Switch tabs to look for the same name in the other list. The number beside each tab always reflects its full size. The footer counts matches and waitlist numbers retain their original positions. Clear the search to reset both lists to page one. Copy link shares the event without the search term.

**Forms.** React Hook Form validates on submit and rechecks edits. The client converts a local start time to UTC and shares Zod rules with the server. The service validates every write independently. A failed post-write refresh preserves the receipt and hides stale counts until a successful read.

## HTTP interface

[Contributor guide and test matrix](CONTRIBUTING.md) · [Response codes and migration notes](docs/api.md) · [AI instructions](AGENTS.md)

The five event endpoints and local inspector endpoint return `{ success: true, code, data }` or `{ success: false, code, message, fields? }`. Clients using the prototype's bare responses must read `data` on success.

| Method and path | Result |
| --- | --- |
| GET /api/database/rows?event=2&page=1 | Local embedded development only, four registration rows by default |
| GET /api/events | items and pagination (page, limit, nextPage). Defaults to page 1 and limit 4 |
| POST /api/events | Create from title, startsAt (UTC ISO string), capacity and optional cover (0–5) |
| GET /api/events/:id | Event, total registrations, selected tab, guests and pagination |
| POST /api/events/:id/registrations | Register a name and email, returning registrationId and position |
| DELETE /api/events/:id/registrations/:registrationId | Cancel using the registering browser's cookie and return promoted (id and name, or null) |

Use JSON for POST requests. Validation errors return 400, unavailable resources return 404, and duplicate or closed registrations return 409.

## Verification

```sh
npm run check
# Optional browser suite in a checkout without another Next dev process
npx playwright install chromium
npm run test:ui
```

Two people can claim the last seat before either sees an updated count. Sequential tests would miss that race, so the integration suite runs concurrent requests against PostgreSQL. Browser tests check the parts an API response cannot prove, including which names appear after a tab switch and whether a failed read can be retried without resubmitting a booking.

The check command runs Vitest unit and isolated PostgreSQL integration tests, ESLint, TypeScript and a production build. The tests include 20 contenders for one seat, duplicate email races, promotion, ownership, privacy and response decoding. Playwright exercises desktop and mobile layouts and holds requests open to check pending states. See the [test matrix](CONTRIBUTING.md#acceptance-checks).

The CI workflow also runs `node scripts/smoke.mjs` against a disposable Compose instance. This creates an event and checks real HTTP status codes, cookies, unauthorized cancellation and promotion. Browser checks during development covered a 375px viewport, a UTC server with different browser timezones, reload persistence and promotion across two sessions.

## AI usage

I used Codex for implementation, tests and documentation. Three decisions changed the direction of the initial AI proposal.

1. **Frontend and scope.** Codex first built a dependency-free JavaScript page. I compared that solution with the role description and asked for a React or Next.js interface that better reflected my frontend experience. The revised version uses Next.js, TypeScript and Tailwind. Keeping the REST routes in the same project preserved single-command startup.
2. **Database choice.** The first version serialized writes with SQLite. After comparing the exercise with the job's emphasis on PostgreSQL and transactions, I chose the proposed PostgreSQL revision. A row lock per event and a real database contention test make the concurrency decision explicit. Deriving positions also avoids the separate status updates suggested in the earlier design.

3. **Dialog visibility.** I spotted the transparent create dialog in Chrome and asked for a visual check of each feature. A passing click test could miss unreadable controls. Codex made the Tailwind configuration explicit, added opaque surfaces and tested computed colors, disabled controls and pending labels in Chrome.

**What was checked.** I compared the proposed submission with the original PDF, especially the distinction between AI-generated changes and personal review. The automated and Chrome checks above were run by Codex. During the prototype, server tests passed despite a broken browser script. Opening the actual page exposed the error. The revised app was also checked through Chrome after the production build.

**Time.** The first implementation and checks took roughly 70 minutes. The original review spanned roughly three hours including revisions. A follow-up added title search, date ranges and navigation restoration beyond that window. Further revisions covered pagination contracts, forms, metadata and browser checks. This is elapsed time, including gaps. I did not track active minutes separately.
