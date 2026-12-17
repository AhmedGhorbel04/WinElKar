# Database design

## Local setup

Start Docker Desktop, then run these commands from the project root. Use the pinned CLI because it reads `supabase/config.jsonc`. The first startup downloads container images. Keep the status output private.

```sh
npx supabase@3.6.0 start
npx supabase@3.6.0 migration up
npx supabase@3.6.0 migration list
npx supabase@3.6.0 db lint
npx supabase@3.6.0 db advisors --level warn
npx supabase@3.6.0 test db
node scripts/local-env.mjs
```

The first migration installs PostGIS in the extensions schema. The environment helper writes the local URL and publishable key only. It refuses to overwrite an existing local configuration. Restart Next.js after changes. Regenerate the schema after migrations with `npx supabase@3.6.0 gen types --schema public > packages/database/src/schema.ts` in a UTF-8 shell.

## First administrator

Create a passenger account and choose **Verify staff email** in the profile. Open the magic link in the same browser. Confirm the owner’s identity before using their UUID from Auth. In the trusted SQL editor run the following transaction with that UUID. Check that exactly one row changes. Keep owner credentials outside the application.

```sql
begin;
update public.profiles
set role = 'ADMIN'
where id = 'verified_user_uuid_here'::uuid and role = 'PASSENGER'
and exists (select from private.staff_mail m join auth.users u on u.id=m.id
            where m.id=profiles.id and m.email=u.email)
returning id, role;
commit;
```

Visit `/admin` and enroll an authenticator. Admin policy checks require both the database role and an AAL2 session. Never use registration metadata to provision a role.

## Relationships

The diagram describes the intended schema. Consult migrations for the current implementation.

```mermaid
erDiagram
  auth_users ||--|| profiles : owns
  profiles ||--o| drivers : applies
  profiles ||--o{ favorites : saves
  profiles ||--o{ notifications : receives
  profiles ||--o{ reports : files
  profiles o|--o{ audit_logs : acts
  cities ||--o{ stops : contains
  cities ||--o{ routes : serves
  transport_operators ||--o{ routes : operates
  transport_operators ||--o{ vehicles : owns
  routes ||--o{ route_shapes : follows
  routes ||--o{ route_stops : orders
  stops ||--o{ route_stops : appears
  routes ||--o{ trips : schedules
  service_calendars o|--o{ trips : governs
  drivers ||--o{ driver_assignments : receives
  vehicles ||--o{ driver_assignments : assigned
  driver_assignments ||--o{ trips : authorizes
  vehicles ||--o| live_positions : reports
  trips ||--o{ position_history : samples
```

Use UUIDs for entities and ordered composite keys for repeated stops. Store multilingual names and a direction per route. Check vehicle and route operators at assignment. Restrict concurrent active trips by driver and vehicle. Keep public fixes free of driver IDs. Index foreign keys, timestamp scans and WGS84 geometries with GiST where applicable.

Keep the last operational fix separate from restricted samples. Initial retention target is one sample per minute for seven days. Configure and test expiry before collecting real positions. Remove active fixes on trip end. Delete personal favorites and notifications with the profile, and review historical references before deleting a driver.
