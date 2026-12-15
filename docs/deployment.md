# Run locally and prepare for deployment

The local setup script opts into a loopback-only fixture preview and low-volume interactive OpenStreetMap tiles. The browser sends the tile server a referrer and requests for visible areas. Remove the two tile variables to disable those requests. Do not bulk-download, prefetch, cache these tiles offline, or use this setup as a production hosting plan.

Use Node 22.16 or a newer patch in the 22 line. Run `npx pnpm@10.34.10 install --frozen-lockfile` from the repository root. If pnpm is absent, prefix subsequent pnpm commands with `npx`. Run `pnpm dev` and open http://localhost:3000.

Copy `config/environment.example` to `apps/web/.env.local` when configuring local services. Keep blank values until a service is ready. The public URL and publishable key identify the Supabase project. Never place private credentials in a public variable. Set APP_URL to the exact origin for auth redirects. Configure tile URLs and attribution together.

Start Docker Desktop for local Supabase. Hosted services are optional. For hosted staging, create a separate Supabase project, check [current allowances](https://supabase.com/pricing) and enable only necessary Auth providers. Configure a Google Web OAuth client with the callback URL displayed by Supabase. Store its secret in Supabase Auth settings. Set Site URL and explicitly allow the app callback for each trusted origin.

Before any release, confirm the project qualifies for [Vercel Hobby](https://vercel.com/docs/plans/hobby), check Supabase quotas and tile licensing, and obtain explicit authorization. Configure the web root as `apps/web`, include workspace packages, configure HTTPS, and repeat the acceptance tests. No public deployment is part of local setup.

## Install and test offline

Set `DEMO_MODE=true` and `APP_URL=http://localhost:3000` for this local exercise. Run `pnpm build` then `pnpm --filter @winelkar/web start --port 3000`. Service worker registration runs in production builds on localhost or HTTPS. Visit `/demo` online first. Check that the worker is active in browser developer tools. Use Install in a supported Chromium browser or Share → Add to Home Screen on iOS. The installed app starts at the home page.

While viewing the map, switch the browser offline. Check for a warning and the disappearance of live vehicles. Reload in the same tab and check the saved stop names, routes, favorites and snapshot time. A new window may show only the offline page. Reconnect and reload for current positions. Test installation separately on actual target phones.

## Release procedure

1. Back up staging and rehearse restoration. Apply reviewed Supabase migrations in order. Check row policies, Realtime publication and the scheduled GPS cleanup. Provision a verified [administrator](operations.md) and require MFA.
2. Disable demo mode and local test flags. Use staging URLs, approved tiles, matching attribution and exact OAuth redirects. Build again after changing public environment variables. Keep test fixtures out of staging.
3. Run the [checks](testing.md) locally. On HTTPS staging, verify email and Google sign-in, logout, account isolation, admin access, driver assignment, GPS expiry and reconnection using consenting testers. Complete the [native checks](driver-app.md).
4. Record the release commit, migration versions and test results. Confirm operator and privacy approvals before publishing. Monitor rejected writes, stale positions and quota usage without recording location payloads. If a release fails, suspend affected writes, restore the prior compatible web build and use a reviewed corrective migration or tested database recovery plan.

When changing offline assets, bump the cache version in `apps/web/public/sw.js`. Verify an existing installation upgrades and retires the previous shell.
