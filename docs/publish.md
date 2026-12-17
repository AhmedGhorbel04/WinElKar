# Publish WinElKar from Windows

Use this for the first public installation. The site runs Next.js server code and needs its own hosted Supabase project. GitHub Pages cannot run the authentication callbacks. Keep the local Docker stack, test accounts and GPS fixtures private.

## 1. Create the backend

Sign in to [Supabase](https://supabase.com/dashboard) and create a new project in an organization you control. Check [free allowances](https://supabase.com/pricing) for database size, traffic, Realtime and inactivity before selecting a plan. Save the generated database password in a password manager. Find the project reference in Project Settings. It is the project identifier, usually the 20 letters before `.supabase.co`.

Open PowerShell in your home directory. Use a new checkout so your local project ID and environment files stay separate.

```powershell
git clone --branch work https://github.com/AhmedGhorbel04/WinElKar.git WinElKar-release
Set-Location WinElKar-release
npx --yes supabase@3.6.0 login
$ref = Read-Host "New Supabase project reference"
if ($ref -cnotmatch '^[a-z]{20}$') { throw "Check the project reference" }
npx --yes supabase@3.6.0 db push --remote=$ref --skip-vault --dry-run
```

Verify that the target is your empty hosted project and review the nine migrations ending in `20261216120000_bus_service.sql`. Stop if the project has existing application data or migration history you did not expect. Run the following in that same window.

```powershell
npx --yes supabase@3.6.0 db push --remote=$ref --skip-vault
npx --yes supabase@3.6.0 migration list --remote=$ref
```

The migrations install PostGIS and set up the tables, policies and live position publication. Check that the scheduled GPS expiry job exists before accepting driver locations. Do not upload seeds or export local users. Keep the private schema out of the exposed API schemas.

## 2. Configure authentication

In Supabase Authentication, enable email and password sign-in and authenticator app (TOTP) enrollment and verification. Turn off **Confirm email** for immediate passenger registration only after the staff verification migration has been applied. This hosted setting is independent of the local CLI configuration.

Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before inviting other users. The default mail service can restrict delivery to team members. Check rate limits, test a staff verification link and password recovery with an external address, and apply the [staff security checks](security.md). Production mail must never point to Mailpit.

## 3. Import the web app

Check [Netlify pricing and terms](https://www.netlify.com/pricing/) for the intended use and available credits. Stay on a free plan without paid add-ons. In [Netlify](https://app.netlify.com/start) import an existing project from GitHub. Give access only to `AhmedGhorbel04/WinElKar`. Choose **work** as the production branch. The older main branch lacks the latest app. A provider subdomain is sufficient.

Leave the base directory at the repository root. If prompted for the monorepo package directory choose `apps/web`. Keep Next.js framework support enabled. The root `netlify.toml` sets Node 22, the build command and the publish directory. Use the Git import workflow so Netlify builds the server functions. Do not upload the .next folder manually.

Set these production variables before deploying. Copy the first two from the **hosted** Supabase project's Connect or API Keys panel.

| Variable                             | Value                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| NEXT_PUBLIC_SUPABASE_URL             | Project URL beginning with https                                                  |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Public client key beginning with sb_publishable_                                  |
| NEXT_PUBLIC_TILE_URL                 | Approved HTTPS raster tile template with {z}, {x} and {y}                         |
| NEXT_PUBLIC_TILE_ATTRIBUTION         | Provider's required credit                                                        |
| APP_URL                              | Optional canonical HTTPS origin override. The build uses Netlify's URL by default |

Set the tile variables together. Without them the route overlay works on a blank background. Check the [tile policy](data-sources.md) before public use. Keep demo mode disabled. Never set a secret key, service role, access token or database password in the frontend. Scope production variables to production. Disable untrusted deploy previews or use isolated staging credentials. Rebuild after changing public settings.

If the use qualifies for [Vercel Hobby](https://vercel.com/docs/plans/hobby), an alternative is to import the same repository with root directory `apps/web`, include files outside the root, select the Next.js preset and set the production branch to `work`. Use the same settings above. The production build can use VERCEL_PROJECT_PRODUCTION_URL when APP_URL is absent.

## 4. Finish and check the public URL

Set Supabase Authentication → URL Configuration → Site URL to the final HTTPS origin. Add exactly that origin followed by each of `/auth/callback` and `/auth/recover` to the allowed redirects. Avoid wildcards. If you changed the domain, rebuild with the matching APP_URL.

Open the HTTPS address in a private window on a second device. Test signup, logout, password recovery and staff email delivery. Verify a passenger cannot access `/admin` or `/driver`. Provision the [first administrator](database.md#first-administrator) in the hosted project, then enroll MFA. Follow [operations](operations.md) to add authorized Sfax routes, stops, buses and assignments. The site launches with an empty fleet. Use consenting testers, review privacy and operator permissions, and test GPS from a phone before sharing live data.

If release checks fail, pause public access through the provider, keep the database intact and follow the [rollback procedure](deployment.md#release-procedure).
