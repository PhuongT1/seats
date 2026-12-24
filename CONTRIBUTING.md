# Developing Seats

Start with `npm run dev` on Node 24. The first run installs the locked packages. Use the embedded database for local work. Keep real credentials in ignored files and document optional configuration in .env.example.

## Adding a feature

Use the smallest set of files that owns the behavior. For example, follow [registrations](src/features/registrations) when adding an operation that changes a queue.

| Location under src | Responsibility |
| --- | --- |
| app/api/.../route.ts | Read route parameters, check origin, resolve session, call one service inside respond. |
| app/.../page.tsx | Compose server reads and client components. Use services directly for server renders. |
| features/&lt;feature&gt;/domain/ | Pure rules such as waitlistPosition. No framework, network or database imports. |
| features/&lt;feature&gt;/server/*.service.ts | Parse inputs, enforce ownership, own transactions and select public fields. |
| features/&lt;feature&gt;/*.schema.ts, *.types.ts, *.constants.ts | Keep wire validation, type contracts and named limits with their owner. Infer inputs from schemas. |
| features/&lt;feature&gt;/*.api.ts | Declare relative paths, methods, expected codes and Zod result schemas. Call request from lib/http/client. |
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

- Keep Axios and response decoding inside the HTTP boundary. Feature hooks own React Query keys. Include every filter, sort and page in the key. Forward AbortSignal to reads. Seed the matching first query from the server render.
- Use useInfiniteQuery for append-only navigation and useQuery for a replaceable page. Keep totals separate from page lengths. After writes, invalidate affected lists and refresh the active detail. Test an interrupted refresh separately from a failed write.
- Use React Hook Form, zodResolver and FormField for text input. Validate on submission and revalidate edits. Keep field errors linked to the input and focus the first invalid field. Preserve submitted values until a successful response.
- Integration files share a disposable cluster and run sequentially. Race tests still issue concurrent requests within one case. Verify narrow layouts at 320 and 375 pixels, and desktop at 1440 pixels.
