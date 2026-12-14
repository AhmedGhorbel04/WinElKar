# Run the checks

Set `PLAYWRIGHT_CHANNEL=chrome` to use a locally installed Chrome instead of downloading Chromium.

Install dependencies with `pnpm install --frozen-lockfile`. Install a matching Chromium with `pnpm exec playwright install chromium` and run `pnpm check`. Use `pnpm format:check` separately. CI runs both commands.

- `pnpm lint` checks source files with ESLint.
- `pnpm typecheck` generates Next route types and checks workspace code in strict mode.
- `pnpm test` runs Vitest tests including locale precedence and browser language negotiation.
- `pnpm build` creates the production application.
- `pnpm e2e` starts that build on port 3100 and exercises Chromium at 360 and 1440 CSS pixels. Leave the port free.

Use synthetic data only. Keep Playwright traces local because they can include sessions. Never point destructive tests at a hosted database. A Chromium mobile viewport cannot verify Safari, Android hardware or background location.
