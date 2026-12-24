# Changing a feature

Read the relevant route, schema, feature hook, service, store and nearest test before proposing a change. Write down the user action, expected result, failure state and data that must remain private. Limit edits to the owners of that behavior.

## Ownership

- Keep page composition, route parameters, SSR and not-found handling in `src/app`. The header owns navigation. The Events directory owns event creation. The development inspector must remain optional.
- Put feature UI in `src/features/<feature>/components`. Put query and mutation hooks alongside the feature. Reuse `src/components` for behavior shared across screens. Extract a component for an independent responsibility, such as filter controls. Avoid files that only forward props or re-export a single symbol.
- Keep browser requests in `src/services`. Use the shared Axios client, validate the response, forward AbortSignal for reads and use codes from `src/constants/http.ts`. Keep raw HTTP and database access out of UI. Never expose server-only imports to client components.
- Keep business decisions in feature services or pure domain functions. Route handlers parse transport input and delegate. Keep Prisma and parameterized SQL in storage adapters. A shared utility in `src/lib` must have no feature dependency.
- Reuse the existing package manager, lockfile, formatter and aliases. Explain a new runtime dependency or top-level directory in terms of a specific responsibility and check for an existing owner.

## Reads and writes

1. Define related values as typed objects in `src/constants`. All list defaults come from `PAGINATION`. Reuse `pagingFields` in strict query schemas. Invalid, repeated and unknown keys must fail. Preserve the public limit range independently of the UI default.
2. For numbered lists use `pageWindow` to clamp when rows disappear. For append-only discovery fetch one extra row, trim it and return a nullable nextPage. Use deterministic ordering and a unique tie-breaker. Never compute totals or waitlist position from a page length.
3. Use a request-local QueryClient on the server. Hydrate with the same keys used by the browser. Include every effective filter, ordering, ID, tab, page and limit in cache identity. Infinite queries use pageParam for the page. Never put credentials or owner digests into query keys.
4. Fetch one selected roster at a time. Preserve per-tab pages and keep private registrations separate. Avoid idle polling. Keep Load more keyboard accessible, guard overlapping requests, preserve loaded cards on failure, and stop when nextPage is null.
5. Validate forms with React Hook Form and shared Zod rules. Repeat validation on the server. Keep inputs on failure. Disable duplicate submission and accidental dismissal while pending. Use a visible pending label, an accessible error and one success notification. A failed refresh after a write must retry the read only.
6. Check keyboard order, focus, long titles, empty content, skeleton dimensions, final partial pages, reduced motion and narrow widths. A successful click alone does not prove that text is visible.

## Naming and review gates

- Use kebab-case filenames and PascalCase React components. Name hooks after their responsibility, e.g. `use-registration-actions.ts`. Use `*.queries.ts` for query options, `*.service.ts` for use cases and `*.postgres.ts` for database adapters. Rename callers and tests in the same change.
- Keep UI labels out of request parameters. Map presets to allow-listed fields and directions. Use the same normalized parameters for SSR, browser requests and cache keys. Test invalid input, equal sort values and page boundaries. Explicitly document removed keys.
- Render cached data for the exact tab and page immediately. Never display another tab's rows or delay a response to show an animation. Reserve the final row geometry during cold reads, set aria-busy and respect reduced motion. Show empty states only after success. Preserve usable data on a refresh failure.
- In browser tests hold the response until the loading assertion passes, then release it. Cover cold, cached, failed and retried reads on both viewports. Assert the URL and request count to detect inactive-tab fetches. Avoid fixed sleeps.

## URL state and Back

- Parse the same URL fields in server prefetch and client hooks. Use the shared helpers in `src/lib/url-state.ts`. Keep unrelated keys. Never copy attendee emails or session data into URLs.
- Commit a search on submit. Compare normalized values before changing history. Push once per distinct search or filter change and reset list depth. Replace the current entry for appended pages and roster pagination. Avoid history writes during render.
- Store infinite depth in the URL and use pageParam for requests. Never add depth to the infinite query key. Cache results by effective filters. Keep the current cards visible while appending placeholders.
- Test Back, Forward, reload and navigating away while another batch is in flight. A late response must never undo navigation. Assert the visible items and scroll position in addition to the URL.

- Keep list metadata under data.pagination using the shared page-meta builders and schemas. Distinguish event totals from filtered counts. Update clients, smoke checks and contract tests in the same change.
- Use patchedUrl for history changes. Cover Enter, clearing the last parameter, Back, reload, repeated searches and retained results under a delayed response. Do not enable actions on stale search cards.
- Keep draft reset local. Confirm destructive actions against the specific registration and enforce ownership on the server. Test keyboard submission and busy controls.
- Generate canonical links only from SITE_URL and public paths. Keep query state, private rows and ownership data out of metadata.

- Rank registrations before applying public name filters. Never filter by email or apply a public filter to the private panel. Test global positions, filtered totals, missing cache entries, cached returns and reload with the same query.
