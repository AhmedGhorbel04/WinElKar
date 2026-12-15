# WinElKar · وين الكار

WinElKar is a public transport tracker for Sfax, Tunisia. The goal is to help passengers find stops, see bus positions and plan trips. SORETRAS is the intended first operator. No live operator integration is available yet.

Read the [roadmap](docs/roadmap.md), [architecture](docs/architecture.md), [database design](docs/database.md), [security model](docs/security.md), [data sources](docs/data-sources.md), [decisions](docs/decisions.md) and [progress](PROGRESS.md).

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

For local authentication, follow [database setup](docs/database.md). Open the verification message at http://127.0.0.1:54324 in the same browser. Google sign-in requires a configured provider and `GOOGLE_AUTH_ENABLED=true`. Do not put a Google client secret in the web app.

Run `pnpm exec playwright install chromium` and `pnpm check`. See [testing](docs/testing.md) for individual commands, [API contracts](docs/api.md) and the [Expo driver setup and device checks](docs/driver-app.md). See [GPS tracking](docs/tracking.md) for the simulator and database checks.
