# WinElKar delivery plan

Build for Sfax first. SORETRAS is the intended operator. No partnership or live feed is assumed. The master brief supplied on 14 December 2026 sets the following release gates. See [progress](../PROGRESS.md) for actual coverage.

| Phase | Deliverable                                                                            | Evidence required                                                                           |
| ----- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 0     | Workspace, source research, architecture, data and trust model                         | Inspect tools, version constraints, local links and Git                                     |
| 1     | pnpm workspace, Turbo, strict TypeScript, Next, shared UI, translations, CI            | Clean install, lint, type checks, unit tests, production build and browser smoke tests      |
| 2     | PostGIS schema, account lifecycle, verified email and Google, role policies, admin MFA | Test registration, recovery, logout, protected pages and cross-account denials              |
| 3     | Responsive map and list, route labels, stops, location and multilingual search         | Exercise small and wide screens, RTL, keyboard and permission denial                        |
| 4     | Validated writes, Realtime, GPS freshness and simulator                                | Reject unauthorized, duplicate and implausible fixes. Verify simulated motion and reconnect |
| 5     | Independent Expo app                                                                   | Verify assignment, trip controls, queue, network loss and background behavior on hardware   |
| 6     | Administration                                                                         | Verify MFA, approvals, resource editing, assignments, audit trail and live fleet            |
| 7     | Search, ETA, planning, favorites and reports                                           | Test ordered stops, transfers, insufficient evidence and account isolation                  |
| 8     | PWA, hardening, accessibility and release                                              | Install offline, measure performance, test demo from clean checkout and review permissions  |

Keep simulated operations separate from public data. Release requires all gates plus permission to deploy. Push notifications and integrations with hardware, rail networks and operator feeds can follow the MVP.
