# Trust boundaries and release checks

Browser bundles, device state, registration metadata and GPS payloads are untrusted. A publishable Supabase key identifies a project. Each request still needs authorization.

| Threat                        | Control to verify                                                                                                                |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Role escalation               | Create passengers only. Protect role columns. Require admin approval for drivers and an MFA session for administration           |
| Cross-account reads           | Explicit grants, row-level security on every exposed table and owner checks for both existing and new rows                       |
| Stolen or expired session     | Server-verified identity, short access lifetime, logout, reauthentication for deletion and session revocation                    |
| Forged trip or replay         | Check current driver, assignment and trip in a transaction. Validate timestamp, rate, accuracy, order and distance               |
| Leaked locations              | Exclude private history from Realtime, separate simulations, expire samples, omit coordinates and credentials from logs          |
| Malicious content or requests | Validate with Zod, bind query parameters, render plain text, validate request origin, use HTTPS and a restrictive content policy |

Review [Supabase policies](https://supabase.com/docs/guides/database/postgres/row-level-security) and [SSR authentication](https://supabase.com/docs/guides/auth/server-side/nextjs) when changing access. Test negative cases with nonprivileged sessions. Use owner access only for maintenance and first-admin provisioning. Never expose service-role credentials.

Before public use, review Tunisian privacy requirements, driver consent, transport operator authorization, retention and data licenses. This design makes no legal compliance claim.
