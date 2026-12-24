# Data safety and verification

## Before changing persistence

- Identify the affected invariant. Create and cancel must acquire the same event lock inside a transaction, check the cutoff under the lock and keep FIFO order by registration ID. If the transaction fails, no partial change may remain.
- Normalize email before enforcing uniqueness per event. Check ownership and event membership for cancellation. Never trust a browser-supplied owner or position. Do not return email, cookies, database URLs or owner hashes in public JSON, hydrated data, inspector rows, screenshots or logs.
- Derive queue positions before filtering private rows. Verify cancellation of both a confirmed seat and a waiting guest, gaps after deletion, late re-entry and simultaneous attempts for the final seat.
- For schema changes, review the Prisma model, migration SQL, foreign keys, indexes and delete behavior. Preserve applied migrations. Check existing-data compatibility and document rollout for destructive changes. Do not reset a developer database or run tests against an external database.
- For new relations review the inspector allowlist, diagram, projection, seed and privacy tests together. Adding a table must never make its rows visible automatically. Keep the local inspector unavailable outside embedded development.

## Evidence for a change

| Change | Required evidence |
| --- | --- |
| Pure rule or input | Vitest cases at bounds, invalid values and a representative valid case |
| Route or storage | Isolated PostgreSQL test of success, rejection, response code and private-field exclusion |
| Paging | First, partial last, empty and out-of-range pages, no duplicates, no unrelated tab requests |
| UI or mutation | Desktop and mobile Playwright, keyboard path, delayed response, recovery and visible result |
| Startup or dependencies | Clean checkout with npm run dev, no preinstalled modules or environment file, disposable seed and HTTP smoke |

Keep tests under `tests/<feature>/{unit,integration,ui}`. Use synthetic fixtures and put shared browser actions in `tests/support`. Follow [the contributor checks](../CONTRIBUTING.md#acceptance-checks). Before handoff run the relevant suites and inspect screenshots. Report exact failures and skipped checks. Never weaken assertions, skip a flaky test or add sleeps to hide a race. Wait for the intended user-visible state.

Inspect the staged diff and file list. Keep secrets, generated clients, local data and test output out of commits. Update API docs, screenshots and migration notes when behavior changes. Never invent experience, measurements or manual verification for assessment answers.
