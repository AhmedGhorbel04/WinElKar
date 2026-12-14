# Run the checks

For integration tests, complete the [local database setup](database.md), enable email verification and leave Mailpit on port 54324. Use only the disposable local project. Set `TEST_LOCAL_AUTH=1` and run `pnpm check`. Playwright uses the production server on port 3100. It creates uniquely named synthetic accounts and checks email links, profile edits, role restrictions, logout and password recovery. The database policy tests run inside a rolled-back transaction.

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
