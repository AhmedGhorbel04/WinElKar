# Run the checks

For integration tests, complete the [local database setup](database.md), use the checked-in passenger signup policy and leave Mailpit on port 54324. Use only the disposable local project. Set `TEST_LOCAL_AUTH=1` and run `pnpm check`. Playwright uses the production server on port 3100. It creates uniquely named synthetic accounts and checks immediate passenger access, staff email links, profile edits, role restrictions, logout and password recovery. The database policy tests run inside a rolled-back transaction.

External Google consent and real authenticator devices need separate manual checks. Keep test traces and Mailpit private.

The Playwright server enables a read-only local preview on `/demo`. Map tests block public OpenStreetMap tile requests and check route overlays, marker selection, search and permission handling without network tiles. Verify the chosen provider separately during a manual map session.

Set `PLAYWRIGHT_CHANNEL=chrome` to use a locally installed Chrome instead of downloading Chromium.

Install dependencies with `pnpm install --frozen-lockfile`. Install a matching Chromium with `pnpm exec playwright install chromium` and run `pnpm check`. Use `pnpm format:check` separately. CI runs both commands.

- `pnpm lint` checks source files with ESLint.
- `pnpm typecheck` generates Next route types and checks workspace code in strict mode.
- `pnpm test` runs Vitest tests including locale precedence and browser language negotiation.
- `pnpm build` creates the production application.
- `pnpm e2e` starts that build on port 3100 and exercises Chromium at 360 and 1440 CSS pixels. Leave the port free.

Use synthetic data only. Keep Playwright traces local because they can include sessions. Never point destructive tests at a hosted database. A Chromium mobile viewport cannot verify Safari, Android hardware or background location.

## Release checks

Run `python3 -B -m unittest discover -s scripts -p test_gtfs.py` for feed validation and `pnpm --filter @winelkar/driver bundle` for the Expo exports. Use the [GPS integration setup](tracking.md) to check delivery after a disconnect, account favorite persistence and report submission. With the same disposable server running on port 3100, run `node scripts/check-admin.mjs --local` to exercise authenticator enrollment, operator creation and mobile filtering.

For an independent smoke test, install from a clean checkout with the frozen lockfile and build without backend credentials. Start the production server with loopback demo mode enabled. Audit `/demo` with mobile Lighthouse and inspect browser performance while interacting with the map. Repeat with representative phones, network conditions and a licensed tile provider before release.

### Mobile lab baseline

Lighthouse 13.8.0 on the production demo in headless cloud Chromium, with simulated mobile throttling, fictional buses and no street tiles, measured performance 68/100, accessibility 100/100 and best practices 100/100. First and largest contentful paint were both 1.6 s. Cumulative layout shift was 0. Total blocking time was 4,340 ms. This is one lab run. It cannot establish field performance or accessibility compliance.

The three longest tasks came from the MapLibre bundle. The map caps pixel density, reuses stop markers across GPS updates and skips redundant geometry updates. Profile startup on a lower-end phone before release, especially map initialization and interaction during the first few seconds. Keep the searchable list available during loading.
