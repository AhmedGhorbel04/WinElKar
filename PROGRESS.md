# WinElKar progress

## Repository setup

The local repository starts on `main`. GitHub accepted the SSH key for `AhmedGhorbel04`. The SSH remote `origin` points to `git@github.com:AhmedGhorbel04/WinElKar.git`.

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
| 7 Passenger tools  | Not started | Journey planning and estimates                                                                                                                                                                                                                  |
| 8 Readiness        | Not started | Offline, accessibility, performance and deployment review                                                                                                                                                                                       |
| Official live data | Blocked     | No verified feed or operator permission                                                                                                                                                                                                         |

Use **In progress** for partial work, **Implemented** for completed code and **Tested** only for checks executed successfully. See the [roadmap](docs/roadmap.md) for acceptance criteria.

## Phase 4 verification

Formatting, lint, type checks, production build, 40 unit tests, 14 desktop and phone browser cases, 20 database access tests and the GPS transaction checks passed locally. Tested with synthetic trips and system Chromium. The hourly expiry job is registered on local Supabase. No operator feed or field GPS was tested.

## Phase 5 verification

The frozen install, formatting, lint, type checks, production web build, 48 unit tests, 14 web browser cases and 20 database access tests passed. Verified trip authorization and GPS marker removal in SQL and through a signed-in local Supabase session. The mobile tests use mocked location, storage and connectivity. Android and iOS Hermes exports and native permission configuration checks passed. No native compile, physical GPS or lock-screen test was possible in the Linux environment. Follow the [device checklist](docs/driver-app.md) before field use. The next software milestone is Phase 6 administration.
