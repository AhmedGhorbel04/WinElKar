# Run locally and prepare for deployment

The local setup script opts into a loopback-only fixture preview and low-volume interactive OpenStreetMap tiles. The browser sends the tile server a referrer and requests for visible areas. Remove the two tile variables to disable those requests. Do not bulk-download, prefetch, cache these tiles offline, or use this setup as a production hosting plan.

Use Node 22.16 or a newer patch in the 22 line. Run `npx pnpm@10.34.10 install --frozen-lockfile` from the repository root. If pnpm is absent, prefix subsequent pnpm commands with `npx`. Run `pnpm dev` and open http://localhost:3000.

Copy `config/environment.example` to `apps/web/.env.local` when configuring local services. Keep blank values until a service is ready. The public URL and publishable key identify the Supabase project. Never place private credentials in a public variable. Set APP_URL to the exact origin for auth redirects. Configure tile URLs and attribution together.

Start Docker Desktop for local Supabase. Hosted services are optional. For hosted staging, create a separate Supabase project, check [current allowances](https://supabase.com/pricing) and enable only necessary Auth providers. Configure a Google Web OAuth client with the callback URL displayed by Supabase. Store its secret in Supabase Auth settings. Set Site URL and explicitly allow the app callback for each trusted origin.

Before any release, confirm the project qualifies for [Vercel Hobby](https://vercel.com/docs/plans/hobby), check Supabase quotas and tile licensing, and obtain explicit authorization. Configure the web root as `apps/web`, include workspace packages, configure HTTPS, and repeat the acceptance tests. No public deployment is part of local setup.
