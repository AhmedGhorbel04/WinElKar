# How WinElKar fits together

One Next.js App Router project serves passengers and administrators. An independent Expo client and a command-line simulator share validation rules. A single Supabase project per environment owns authentication, PostgreSQL with PostGIS and Realtime.

```mermaid
flowchart LR
  Passenger --> Web
  Admin --> Web
  Web --> Auth
  Driver --> Auth
  Simulator --> Auth
  Driver --> Ingestion
  Simulator --> Ingestion
  Ingestion --> DB[(Postgres + PostGIS)]
  Web --> DB
  DB --> Realtime --> Web
```

## Workspace boundaries

- `apps/web` renders the application shell and protected pages on the server. Keep maps, geolocation, network status and subscriptions on the client.
- `apps/driver` owns location permission, trip state and the bounded retry queue. `apps/simulator` runs against isolated demo identifiers.
- `packages/config`, `types`, `validation`, `database` and `ui` share compiler settings, contracts, input rules, generated schema types and reusable controls respectively. Introduce packages when consumed.
- `supabase/migrations` versions the schema. Keep test fixtures separate from production migrations.

## Position lifecycle

Authenticate each source, validate the message, then lock the trip and confirm assignment inside the database transaction. Replace only newer valid fixes. Sample history separately. Publish operational fields only. Fetch an initial viewport snapshot, subscribe to the relevant vehicles and refresh on reconnect. Unsubscribe on navigation or filter change.

Use client-side passenger location only on request. Start with Sfax and allow manual stop selection. Compute route progress on the directed line. Hide uncertain arrivals when direction, accuracy, freshness or speed is insufficient. Use African local time for schedules (`Africa/Tunis`) and UTC instants for fixes.
