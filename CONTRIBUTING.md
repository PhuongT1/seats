# Developing Seats

Shared review guides for contributors and AI tools cover [feature ownership and paging](.ai-rules/features.md) and [data safety and verification](.ai-rules/data-and-review.md).

Start with `npm run dev` on Node 24. The first run installs the locked packages. Use the embedded database for local work. Keep real credentials in ignored files and document optional configuration in .env.example.

## Adding a feature

Use the smallest set of files that owns the behavior. For example, follow [registrations](src/features/registrations) when adding an operation that changes a queue.

| Location under src | Responsibility |
| --- | --- |
| app/api/.../route.ts | Read route parameters, check origin, resolve session, call one service inside respond. |
| app/.../page.tsx | Use the event prefetch module and HydrationBoundary for interactive pages. The local inspector renders its first page on the server and uses useInfiniteQuery for additional rows. |
| features/&lt;feature&gt;/domain/ | Pure rules such as waitlistPosition. No framework, network or database imports. |
| features/&lt;feature&gt;/server/*.service.ts | Compose services against EventStore or WithQueue. Keep queue decisions in registration.workflow.ts. |
| features/&lt;feature&gt;/server/*.postgres.ts | Own Prisma access, transaction scope and database locking. |
| features/&lt;feature&gt;/*.schema.ts, *.types.ts | Keep wire validation, type contracts and named limits with their owner. Infer inputs from schemas. |
| constants/ | Group limits, paths, HTTP codes and paging defaults in typed objects. |
| services/*.ts | Declare relative paths, methods, expected codes and Zod result schemas. Call request from lib/http/client. |
| features/&lt;feature&gt;/components/ and use-*.ts | Render the workflow and coordinate async state. |
| components/ui and components | Keep generic controls in ui and shared interactions such as Modal and PendingButton in components. |
| lib/http | Own transport, status mappings and serialization. See the [contract](docs/api.md). |

Use PascalCase component names, camelCase functions, kebab-case filenames and named exports except Next entry points. Keep feature-specific helpers local. Share a rule when consumers need the same behavior. Import shared modules through @/ and use type-only imports for types. Avoid forwarding barrels. Use explicit units for timeouts and body limits. ESLint checks HTTP and persistence imports, hook usage and type imports.

## Example change

For a new registration conflict, add one stable code and status to failures, throw AppError from the service, and handle the code in the feature hook. Update the API table. Test the business condition, the route status and body, and how the form recovers. A change to the queue must preserve the event lock before writes, event-scoped email uniqueness, cancellation ownership and FIFO order. Keep emails and session digests out of the roster, the inspector, logs and screenshots.

## Acceptance checks

| Feature | Unit | Integration | Browser |
| --- | --- | --- | --- |
| Events | title, time and capacity rules | create, list and read through handlers | directory, filters, create, invalid date, missing event and share |
| Registrations | normalized identity, queue arithmetic | real PostgreSQL contention, ownership, duplicate and promotion | reserve, join, retry, cancel, promotion, closed and stale data |
| Local explorer | query parsing | pagination and private field exclusion | event selection and related rows |
| HTTP | body limits, origin, client decoding | status, envelope and cookie boundary | delayed responses and connection failures |

Run `npm run check` before a PR. Use `npm run test:unit` for pure logic or `npm run test:integration` for isolated PostgreSQL tests. The route tests replace Next's cookie store. The [smoke script](scripts/smoke.mjs) exercises real HTTP cookies only on a disposable server.

For interactive changes stop the local Next dev process in that checkout, install Chromium once with `npx playwright install chromium` and run `npm run test:ui`. Alternatively use `SEATS_BROWSER=chrome npm run test:ui` with installed Chrome. Playwright starts a separate temporary database. Inspect test-results on both viewports. Check text contrast, focus, scrolling, wrap, disabled controls and recovery during a delayed response. Capture screenshots using synthetic data. Keep traces local unless needed for debugging.

## Client data and forms

- Keep Axios and response decoding inside the HTTP boundary. Feature hooks own React Query keys. Include every filter, sort and page in the key. Forward AbortSignal to reads. Use event.queries.ts for shared keys and never reuse a server QueryClient across requests. Propagate cached prefetch errors to the page boundary.
- Use useInfiniteQuery for append-only navigation and useQuery for a replaceable page. Keep totals separate from page lengths. Key roster reads by event ID, tab, page and limit. After registration writes, invalidate affected lists and refresh only the destination tab and personal panel. Avoid polling inactive tabs. Test an interrupted refresh separately from a failed write.
- Use React Hook Form, zodResolver and FormField for text input. Validate on submission and revalidate edits. Keep field errors linked to the input and focus the first invalid field. Preserve submitted values until a successful response.
- Integration files share a disposable cluster and run sequentially. Race tests still issue concurrent requests within one case. Verify narrow layouts at 320 and 375 pixels, and desktop at 1440 pixels.


## Reviewing an API change

1. Define the status and message in constants/http.ts. Use SUCCESS, FAILURE and METHOD in production code. Keep wire literals in contract tests to detect accidental renaming.
2. Add the request to [services](src/services) and import it from a feature hook. Components consume hooks. Use useMutation for every write. Cancel obsolete reads before a write, invalidate the relevant cache keys after success and keep a failed read distinct from a failed write.
3. Use `DEFAULT_FILTER` and `PAGINATION` for defaults. Map UI presets through `directoryParams` and validate `sortBy` and `order` at the API boundary. Test cache keys when adding a filter or a page dimension. Use [server prefetch](src/features/events/server/prefetch.ts) for the initial data and avoid serializing private fields.
4. Test queue policy with a stub LockedQueue. Test transaction boundaries and ownership with the PostgreSQL adapter. ESLint restricts direct imports of the transport, service modules and Prisma.

Implementation references include [TanStack SSR](https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr) and [mutation invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations).

## Test ownership

Use `tests/<feature>/unit`, `tests/<feature>/integration` and `tests/<feature>/ui`. Put shared browser helpers in `tests/support` and HTTP contract checks in `tests/http`. Keep setup local to the scenario. Each spec must run on its own against fresh fixtures.

Run `npm test -- tests/registrations` for a single feature with its temporary database or `npm run test:ui -- tests/database` for browser checks. Run `npm run test:unit` or `npm run test:integration` to select a test level across features.

## Adding a database relationship

1. Add the model, relation, uniqueness rules and indexes to prisma/schema.prisma. Create a new migration on a disposable development database, review its SQL and test with existing rows and a clean database.
2. Keep the inspector opt-in. For a one-to-many relation with an id primary key, add the parent and child columns to [INSPECTOR_RELATIONS](src/constants/database.ts). Prisma checks the model and field names. The diagram and metadata query share the resulting list. Verify the cardinality and notes against the migration. Other key shapes require a matching diagram change.
3. The row viewer only displays event registrations. Any additional row view needs an explicit projection, pagination, the embedded-development guard and privacy tests. Never accept SQL or a table name from the browser.
4. Extend feature tests for ordering, data boundaries, foreign key behavior and the new UI. Keep seed changes repeatable.
