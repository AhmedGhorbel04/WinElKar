# WinElKar progress

## Repository setup

Initial setup used `main` and verified GitHub SSH access for `AhmedGhorbel04`. Cloud development uses `work` with an HTTPS origin.

- Verified read and push permissions. The first fetch found an empty repository.
- Saved the development workflow in [AGENTS.md](AGENTS.md).
- Verified that all 24 entries in `skills-lock.json` have installed skill instructions.
- Tested `.gitignore` with 20 paths that should stay local and 9 paths that should remain visible to Git. All passed.
- Application checks began in Phase 1.

## Development checklist

| Phase              | Status      | Evidence or outstanding work                                                                                                                                                                                                                    |
| ------------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 Research         | Implemented | Reviewed the brief, dependencies, architecture, security and Sfax catalogs. Docker Engine 29.8.1 started. No application targets yet                                                                                                            |
| 1 Foundation       | Tested      | Frozen install, lint, strict type checks, 8 Vitest cases, production build, formatting and 2 Chrome tests passed at 360 and 1440 px. CI added.                                                                                                  |
| 2 Authentication   | Tested      | Local Supabase email signup, verification, login, recovery, profile edits and logout passed. All 20 pgTAP checks passed. Google OAuth and MFA enrollment still need testing.                                                                    |
| 3 Map              | Tested      | 32 unit tests and 12 Playwright cases passed with local Auth, plus ESLint, types, production build and formatting. Demo overlays, search and location verified. Street tiles and operational data need a manual check. Favorites are in memory. |
| 4 Tracking         | Tested      | Validated ingestion, history sampling and expiry, GPS states and simulator. Verified two drivers, passenger Realtime frames and movement after reconnect on local Supabase. See [tracking](docs/tracking.md).                                   |
| 5 Driver           | Implemented | Expo SDK 55 app, assignment checks, trip controls, background task and bounded queue. Both bundles exported. Native builds and physical device verification remain open.                                                                        |
| 6 Administration   | Tested      | Local MFA login, operator creation, mobile filtering, approval, route ordering, vehicle editing, assignment release and audit checks passed. See [operations](docs/operations.md).                                                              |
| 7 Passenger tools  | Tested      | Direct and transfer trips, nearby stops, ETA safeguards, favorites and private reports. 51 unit tests, 16 browser cases across runs and 22 database checks passed. Synthetic GTFS import tested in a rolled-back transaction.                   |
| 8 Readiness        | Tested      | Desktop Chromium installation, offline recovery, clean demo build, security review and mobile Lighthouse audit. Physical phone and public release checks remain open.                                                                           |
| Official live data | Blocked     | No verified feed or operator permission                                                                                                                                                                                                         |

Use **In progress** for partial work, **Implemented** for completed code and **Tested** only for checks executed successfully. See the [roadmap](docs/roadmap.md) for acceptance criteria.

## Phase 4 verification

Formatting, lint, type checks, production build, 40 unit tests, 14 desktop and phone browser cases, 20 database access tests and the GPS transaction checks passed locally. Tested with synthetic trips and system Chromium. The hourly expiry job is registered on local Supabase. No operator feed or field GPS was tested.

## Phase 5 verification

The frozen install, formatting, lint, type checks, production web build, 48 unit tests, 14 web browser cases and 20 database access tests passed. Verified trip authorization and GPS marker removal in SQL and through a signed-in local Supabase session. The mobile tests use mocked location, storage and connectivity. Android and iOS Hermes exports and native permission configuration checks passed. No native compile, physical GPS or lock-screen test was possible in the Linux environment. Follow the [device checklist](docs/driver-app.md) before field use.

## Phase 8 verification

Tested the production demo without backend credentials from a clean source export using the frozen lockfile. Chromium returned no installability errors in a fresh persistent profile. Installation and launch succeeded through the DevTools protocol. Offline browser tests checked the cache allowlist, removal of vehicles, a saved favorite after reload and recovery on reconnect.

Local Supabase passed 22 database tests and the GPS transaction checks. Verified admin MFA and mobile filtering, two simulated drivers, WebSocket delivery after reconnect, signed-in favorite persistence and a private report. Both Python GTFS tests passed. See [testing](docs/testing.md) for performance measurements and [deployment](docs/deployment.md) for the release checklist.

Next steps require Google provider configuration, Android and iOS hardware for driver background and installed web app checks, permission to publish and an authorized data source for real service. No public release or live operator trial has taken place.

The final web checks passed lint, strict types, 52 unit tests, the production build and 18 desktop and phone browser cases with local authentication. Lighthouse measured 68 performance, 100 accessibility and 100 best practices. Main-thread blocking during map startup remains a performance concern.

## Admin authenticator setup

Fixed the development QR image error and the Supabase name conflict after interrupted enrollment. Retrying replaces only unverified authenticator setups when there is no verified authenticator. The local development browser check decoded the first and replacement QR images, verified the second code, opened administration and confirmed that a verified account returns to the code field. The admin role and MFA requirements remain unchanged.

## Driver selection, passenger search and staff verification

Added the protected browser driver page and named assignment selection in Expo. The initial GPS request now runs while parked. Browser sharing requires a fresh fix after starting. The passenger planner distinguishes permission, availability and timeout failures and offers a retry. Bus search includes last observed returns and elapsed time, even after the trip ends. Passenger signup now opens the map immediately. Driver applications and new administrators require mailbox verification. Administrator MFA remains in force.

Local tests used Supabase, Mailpit and controlled browser coordinates. Verified choosing the second bus, transmitting departure and return fixes, seeing the updated duration on the passenger map, ending the trip and finding the return again after reload. Verified admin MFA and operator creation, 24 database tests, GPS transaction checks, lint, type checks, 54 unit tests, 20 desktop and phone browser tests, production build and both Expo exports. Physical phone GPS and background behavior remain unverified. See the driver and passenger guides for field checks.

## Public hosting preparation

Added Netlify monorepo build settings and HTTPS callback origin selection for Netlify and Vercel production builds. Formatting, lint, strict type checks, 63 unit tests and 20 browser tests passed. After a clean frozen install the production build rejected missing hosted credentials as intended. A second build with synthetic public settings passed. The local production server showed sign-in, omitted the demo link and redirected an invalid callback to the configured HTTPS origin. See [publishing from Windows](docs/publish.md).

Public deployment is pending owner-created hosting accounts, plan eligibility and hosted configuration. The environment blocked provider access, so no public URL, hosted database, email delivery or provider-side build has been verified. No accounts, operational records or secrets were exported.
