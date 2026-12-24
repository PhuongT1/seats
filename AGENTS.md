# Seats contributor instructions

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the relevant feature before changing code. Check git status and preserve unrelated work. Keep changes inside Seats.

## Choose the rules for your change

- For UI, API, folder structure, forms or caching, read [Feature ownership and request flow](.ai-rules/features.md).
- For data, migrations, tests and final review, read [Data safety and verification](.ai-rules/data-and-review.md).
- For a change spanning layers, use both. If guidance conflicts with a requested change, identify the affected behavior and update the rule and tests together. Keep one canonical copy of each rule.

## Project invariants

- Trace a change from the component to its feature API, route, service and database rule. Reuse existing owners. Keep domain rules pure.
- Follow [the API contract](docs/api.md). Add codes to constants/http.ts first. Use request and respond. Never branch on English messages or silently retry a mutation.
- Keep migrations additive where possible. Preserve queue ordering and owner checks. Use temporary databases for verification. Never seed an external database, log credentials or commit local configuration.
- Follow [client data and forms](CONTRIBUTING.md#client-data-and-forms) for React Query keys, invalidation, paging limits and React Hook Form. Never infer seats or queue positions from a page length.
- Route browser requests through src/services via feature hooks. Use React Query mutations for writes and shared keys for server prefetch and browser reads. Follow [API change rules](CONTRIBUTING.md#reviewing-an-api-change) for constants and storage boundaries.
- For forms, check pending, failure, recovery and success. Prevent duplicate submission and closing a pending dialog. Preserve input on failure. Check computed modal, input and button colors on desktop and mobile.
- Group related values in typed objects under `src/constants/`. Keep tests under `tests/<feature>/{unit,integration,ui}` and shared browser helpers under `tests/support`.
- Add Vitest unit and integration coverage for changed rules. Run affected checks and inspect Playwright captures for UI changes. Report actual outcomes and outstanding checks. Avoid invented personal claims in the assessment.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
