# Trust boundaries and release checks

The web proxy refreshes session cookies and sets a per-request script nonce, frame restrictions and private cache controls. Server routes verify the user with Supabase Auth. Database policies check the profile and admin assurance level independently. Passenger removal requires an active session created within five minutes. Staff accounts need an administrative review to preserve trip records.

The fixture preview reads a bundled fictional dataset only. It requires an explicit demo setting and a local application origin. Operational pages still require a registered user. Never use the preview to authorize a write.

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

## Offline storage and shared devices

The service worker precaches only the offline page, its CSS and script, two icons and the manifest. It tries the network for page navigation and serves the static fallback on network failure. It does not store authenticated responses, map tiles, reports or GPS records. Never add account pages or API responses to the shell.

The map saves route and stop labels, favorite flags, language, demo status and a timestamp in session storage. Navigating to another app page outside the map and demo clears this snapshot. A restored tab may preserve it. Demo favorites use local storage. Account favorites are subject to database row policies. Sign out and close tabs on shared devices. Clear site data when needed. Treat offline names and favorite flags as potentially sensitive.

## Passenger registration and staff verification

Local Supabase automatically confirms new passenger signups. Treat the supplied address and the automatic confirmation timestamp as unverified. New staff must use the email magic link from the profile. Only a signed magic-link session with a matching current email can record proof in the private staff table. Driver applications require that proof through row policies. Administration requires proof, the administrator role and AAL2. Existing confirmed staff and existing applicants are migrated under the previous confirmation policy. Verify identity independently before approval and never grant a role based on the typed email alone.

Apply the migration before enabling automatic sign-in on hosted projects. Configure exact callback redirects, email delivery, rate limits and abuse controls. Local Mailpit is for controlled testing only. Anyone with inbox access can follow its links.
