# WinElKar · وين الكار

WinElKar is a public transport tracker for Sfax, Tunisia. The goal is to help passengers find stops, see bus positions and plan trips. SORETRAS is the intended first operator. No live operator integration is available yet.

Read the [roadmap](docs/roadmap.md), [architecture](docs/architecture.md), [database design](docs/database.md), [security model](docs/security.md), [data sources](docs/data-sources.md), [decisions](docs/decisions.md) and [progress](PROGRESS.md).

For a public HTTPS installation, follow the [Windows hosting guide](docs/publish.md).

## Start the web app

Install Node 22.16 and pnpm 10.34.10. On Windows you can use `npx pnpm@10.34.10` in place of `pnpm`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. The Next.js App Router shell uses React, Tailwind CSS, shadcn/ui, self-hosted fonts and next-intl. Switch between Arabic, French and English without an account. Turborepo coordinates the workspaces.

## Configure and verify

To preview the map with six fictional stops and two sample buses, set `DEMO_MODE=true` in `apps/web/.env.local` and restart the web server. Visit http://localhost:3000/demo. Only a loopback app origin enables this fixture page. It has no access to operational data. The passenger page at `/map` requires an account.

For street tiles, set `NEXT_PUBLIC_TILE_URL` to an HTTPS raster template containing `{z}/{x}/{y}` and set `NEXT_PUBLIC_TILE_ATTRIBUTION` to the required credit. Without a provider, lines and stops render over a neutral background. See [the provider policy](docs/data-sources.md) before enabling public tile requests.

Copy `config/environment.example` to `apps/web/.env.local` for service configuration. The shell works with no credentials. See [local services and deployment](docs/deployment.md) for variables, Google OAuth and hosting considerations.

For local authentication, follow [database setup](docs/database.md). Passengers go straight to the map. Drivers and new administrators use **Verify staff email** in their profile and open the link from http://127.0.0.1:54324 in the same browser. Google sign-in requires a configured provider and `GOOGLE_AUTH_ENABLED=true`. Do not put a Google client secret in the web app.

Run `pnpm exec playwright install chromium` and `pnpm check`. See [testing](docs/testing.md) for individual commands, [API contracts](docs/api.md) and the [Expo driver setup and device checks](docs/driver-app.md). See [GPS tracking](docs/tracking.md) for the simulator and database checks.

## Try the demo on Windows

If you have unfinished edits in WinElKar, use a separate folder. From your home directory in PowerShell with Node 22.16 installed, run

```powershell
git clone --branch work https://github.com/AhmedGhorbel04/WinElKar.git WinElKar-preview
Set-Location WinElKar-preview
npx pnpm@10.34.10 install --frozen-lockfile
$env:DEMO_MODE = "true"
$env:APP_URL = "http://localhost:3000"
npx pnpm@10.34.10 dev
```

Open http://localhost:3000/demo, switch to English and plan a trip from Almond Garden to Star Library. Look for a transfer at Moon Gate. Save a stop, reload and check Favorites. The [passenger guide](docs/passenger.md) explains the estimates and GTFS limitations.

Stop the server with Ctrl+C. To test the simulator without sending GPS data, run `node --experimental-strip-types apps/simulator/run.mjs --dry-run`. For the offline demo use the [production build instructions](docs/deployment.md). To test assignments, tracking and private reports, set up [local Supabase](docs/database.md), then follow the [admin guide](docs/operations.md) and [simulator checks](docs/tracking.md).

## How it fits together

The Next.js web app combines a multilingual MapLibre passenger map and an MFA-protected admin console. Administrators manage operators, routes, stops, vehicles and assignments. The Expo driver app submits GPS samples for active trips. Supabase Auth identifies each user. PostgreSQL and PostGIS enforce access and validate movement, and Supabase Realtime delivers current positions to the map.

For a local database, start Docker Desktop, run `npx supabase@3.6.0 start`, then `npx supabase@3.6.0 migration up` and `node scripts/local-env.mjs`. The helper expects no existing web environment file. See [database setup](docs/database.md) before editing an existing configuration.

For staging, build the `apps/web` workspace with the target public Supabase settings, configure the trusted HTTPS origin, disable demo mode and follow the [release procedure](docs/deployment.md). Public release still needs authorization. No official feed is connected. Travel times are estimates. Google sign-in requires provider configuration, and the driver app needs field tests on Android and iOS.

## Test a driver and a passenger together

For an existing checkout keep its Supabase project ID. Stop the local stack with `npx supabase@3.6.0 stop` before updating. Start it again with `npx supabase@3.6.0 start` and run `npx supabase@3.6.0 migration up`. The restart loads the passenger email policy. Leave demo mode off. No database reset is required.

1. Register a driver using a dedicated email. In **Profile** verify the staff email and choose **Apply to drive**. Sign in separately as an administrator and approve the application.
2. In **Vehicles**, enter the public bus name under **Bus name / code**. Assign the driver one or more active buses, each with a route that has ordered stops in Sfax. Use Sfax as the French city name.
3. On the driver device open `/driver`, select a bus and start the trip while parked. Allow location and wait for the last update time. Use localhost or trusted HTTPS. Keep the browser foregrounded. See [driver setup](docs/driver-app.md) for background tracking.
4. In a separate passenger browser open `/map`, select **All** and search by bus name. Open the bus for its last recorded return and elapsed time. The [passenger guide](docs/passenger.md) explains how to test a round trip.
