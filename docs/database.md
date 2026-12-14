# Database design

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
