# End-to-end tests

Playwright test suite covering the whole admin panel: auth (login, forgot/reset password,
logout, session expiry), navigation/layout, and every CRUD module (Users, Policies, Carriers,
Claim Types, Claims), plus Agents, Profile and the Dashboard.

The suite never talks to the real backend. `e2e/support/mockServer.ts` intercepts every request
to `VITE_API_URL` (read straight from `.env`) with an in-memory fake API, seeded with fixed data
per test via the `mock` fixture in `e2e/support/fixtures.ts`. This keeps the suite fast,
deterministic, and safe to run in CI without credentials or a live database.

## Running

```
npm run test:e2e          # headless run
npm run test:e2e:ui       # interactive UI mode
npm run test:e2e:report   # open the last HTML report
```

The config starts the Vite dev server automatically (`playwright.config.ts`).

## Adding a test

Import `test`/`expect`/`loginViaUi` from `../support/fixtures`. The `mock` fixture is a fresh
`MockServer` per test (see `e2e/support/mockServer.ts` for seed data and endpoint behavior) —
mutate its arrays or add a one-off `page.route(...)` override in a test when you need a specific
error or edge case.
