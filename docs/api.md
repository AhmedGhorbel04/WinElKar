# Service contracts

The web shell uses a Next.js server action for language changes. It accepts only `ar`, `fr` and `en`. The preference is stored in a first-party cookie for one year.

## Submit a position

Use `supabase.rpc('ingest_position', { fix })` with an authenticated driver session. The RPC accepts exactly these fields.

```json
{
  "vehicle_id": "10000000-0000-4000-8000-000000000001",
  "trip_id": "10000000-0000-4000-8000-000000000002",
  "latitude": 34.7406,
  "longitude": 10.7603,
  "speed_kmh": 30,
  "heading": 120,
  "accuracy_m": 10,
  "recorded_at": "2026-12-15T12:00:00.000Z",
  "source": "driver_phone"
}
```

Use current UTC time. The database derives the driver from the session and the route from the active assignment. Approval, role, vehicle, operator and trip must match. Only a registered local demo pair can submit `simulator`. Never retry a rejected sample as a different source.

The response is `accepted`, `forbidden`, `invalid`, `timestamp`, `replay`, `rate` or `movement`. Anonymous requests lack execute permission. Validate coordinates, speed from 0 to 150 km/h, heading from 0 up to but excluding 360°, and accuracy from 0 to 100 m. Reject fixes over 120 seconds old or over five seconds ahead. Recording times must increase. Accepted writes must be at least two seconds apart. Reject jumps faster than 150 km/h after allowing both accuracy radii. See [tracking](tracking.md) for simulator and retention settings.
