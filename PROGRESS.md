# WinElKar progress

## Repository setup

The local repository starts on `main`. GitHub accepted the SSH key for `AhmedGhorbel04`. The SSH remote `origin` points to `git@github.com:AhmedGhorbel04/WinElKar.git`.

- Verified read and push permissions. The first fetch found an empty repository.
- Saved the development workflow in [AGENTS.md](AGENTS.md).
- Verified that all 24 entries in `skills-lock.json` have installed skill instructions.
- Tested `.gitignore` with 20 paths that should stay local and 9 paths that should remain visible to Git. All passed.
- Application checks began in Phase 1.

## Development checklist

| Phase              | Status      | Evidence or outstanding work                                                                                                                                                                      |
| ------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 Research         | Implemented | Reviewed the brief, dependencies, architecture, security and Sfax catalogs. Docker Engine 29.8.1 started. No application targets yet                                                              |
| 1 Foundation       | Tested      | Frozen install, lint, strict type checks, 8 Vitest cases, production build, formatting and 2 Chrome tests passed at 360 and 1440 px. CI added.                                                    |
| 2 Authentication   | Implemented | 20 isolated PostgreSQL assertions, 24 unit tests, 6 Chrome checks, lint, format, types and production build passed. Email tests pending local stack. Google and MFA enrollment need verification. |
| 3 Map              | Not started | Passenger map and discovery                                                                                                                                                                       |
| 4 Tracking         | Not started | GPS pipeline and simulator                                                                                                                                                                        |
| 5 Driver           | Not started | Expo and device tests                                                                                                                                                                             |
| 6 Administration   | Not started | Fleet and operations                                                                                                                                                                              |
| 7 Passenger tools  | Not started | Journey planning and estimates                                                                                                                                                                    |
| 8 Readiness        | Not started | Offline, accessibility, performance and deployment review                                                                                                                                         |
| Official live data | Blocked     | No verified feed or operator permission                                                                                                                                                           |

Use **In progress** for partial work, **Implemented** for completed code and **Tested** only for checks executed successfully. See the [roadmap](docs/roadmap.md) for acceptance criteria.
