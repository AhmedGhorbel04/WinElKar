# Operations

Use a disposable Supabase stack first. Apply all migrations. A database owner provisions the first administrator by updating the role of a verified account in public.profiles to ADMIN. Verify the account UUID independently. Use the account page to open Administration and enroll a TOTP authenticator. Both the web application and the database require MFA. Sign out on shared devices.

1. Create the city (use Sfax for the French name) and operator. Create stops with three names and WGS84 coordinates. Set accessibility only when known.
2. Create a directional route, select at least two stops in travel order and paste a GeoJSON LineString geometry with longitude first if available. A missing shape prevents distance-based ETAs. Use a separate direction for the return journey.
3. Create an active vehicle under the same operator. An applicant verifies their staff email in the profile before applying. Verify identity and authorization outside the app before approving. Select an approved driver, vehicle and line in Assignments. Repeat with another vehicle to offer the driver a choice. Only one trip may be active per driver or vehicle.
4. The driver starts and ends the journey from the browser driver page or Expo client. Release an assignment after its trip ends. Editing active journey resources is restricted. Audit entries record changes without storing credentials.
5. Fleet status refreshes every 15 seconds. The Map link opens the Sfax passenger map with live updates. Use Reports to review and resolve feedback. Settings opens the account and language controls.

Run `node scripts/check-admin.mjs --local` with the local Supabase CLI, Playwright Chromium and a locally configured production web server on port 3100. Use only a throwaway database. It creates a test user, enrolls TOTP, creates a demo operator and demotes the test administrator. Run `supabase test db` for rollback-only access checks.
