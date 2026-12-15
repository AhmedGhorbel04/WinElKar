# GPS tracking

## See movement without a database

Set `DEMO_MODE=true` in `apps/web/.env.local`, use a loopback APP_URL and start `pnpm dev`. Open `/demo`. The two fictional buses move every three seconds and stop at the terminus. Reload to restart. This preview never writes to Supabase.

Run the CLI from the repository root with Node 22.16.

```sh
node --experimental-strip-types apps/simulator/run.mjs --dry-run
```

The dry run samples ten ticks without transmitting anything.

## Exercise real ingestion locally

Use an isolated local Supabase project with no operational data. Start it with `supabase start`. Set the public URL to `http://127.0.0.1:54321` and use its publishable key in the web app. Keep demo mode enabled and restart the app. Use two new throwaway driver accounts and a separate passenger. Never use real drivers or hosted credentials.

For an automated check, build the web app with the local public URL and publishable key. Run the commands below in separate terminals with the Supabase CLI on PATH, Docker running and Playwright Chromium installed. The check creates two new drivers and a passenger in the local database and leaves them in place for inspection. It verifies actual WebSocket messages and vehicle movement across a browser disconnect. It reads local admin credentials only to create test accounts. GPS writes use driver sessions.

```sh
APP_URL=http://localhost:3100 DEMO_MODE=true pnpm --filter @winelkar/web start --port 3100
node apps/simulator/check.mjs --local
```

For manual simulation, after both demo accounts have signed up, pass their UUIDs to the fixture script. It promotes only passenger accounts and creates one-hour assignments, route shapes and trips. It prints vehicle and trip UUIDs in garden then palm order.

```sh
docker exec -i supabase_db_WinElKar psql -U postgres -X -v ON_ERROR_STOP=1 \
  -v garden_driver="$GARDEN_DRIVER" -v palm_driver="$PALM_DRIVER" < apps/simulator/fixtures.sql
```

Provide `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `DEMO_BUSES` in the simulator process environment. The latter is a JSON array with one object per vehicle. Each object needs the returned `vehicle_id`, `trip_id`, its driver's short-lived Supabase access `token`, a `route` of `garden` or `palm`, and a numeric `speed` in km/h above zero and at most 100. Keep tokens out of shell history and source control.

```sh
INTERVAL_SECONDS=10 FAULT=traffic node --experimental-strip-types apps/simulator/run.mjs
```

Sign in as the passenger at `/map`. Look for the simulated label and movement on D1 and D2. The simulator sends to a fixed loopback endpoint with redirects disabled. Press Ctrl+C to stop or add `--once` for one transmission. Each run starts at the origin. Use new trips and vehicles for a fresh run to avoid an impossible jump. Dispose of the local fixtures with the test project.

Intervals range from 3 to 120 seconds. Vehicles dwell for 15 seconds at each stop. The default `FAULT=none` uses constant cruising speed. Traffic slows alternate segments. Use `disconnect`, `stale` or `accuracy` to skip transmissions, send three-minute-old timestamps or report 250 m uncertainty on ticks 4–6 of every ten. Bad fixes must be rejected.

## Verification and maintenance

Run `pnpm test` for movement and freshness. Run the following rollback-only checks as the database owner on a disposable local instance.

```sh
docker exec -i supabase_db_WinElKar psql -U postgres -X -v ON_ERROR_STOP=1 < supabase/checks/tracking.sql
```

The passenger map refreshes its route snapshot after Realtime changes, resubscription and browser reconnect. A 30-second poll covers missed events. Disable networking in the passenger browser while the CLI continues, then restore it and check the new position. Markers interpolate between observations for 750 ms unless reduced motion is enabled. The map never extrapolates past the last fix.

Edit `thresholds` in `apps/web/transit/tracking.ts` to tune freshness. Live lasts through 30 seconds, delayed through 120, stale until 300 and offline thereafter. Simulations always have their own state. Ending a trip removes the marker immediately on the next snapshot.

Only database owners should configure `private.gps_policy`. History defaults to one sample per minute for seven days. The migration schedules hourly cleanup when pg_cron is installed or available and preloaded. Otherwise schedule `select private.expire_positions()` hourly with an owner job before collecting real data. It also removes abandoned live rows older than one hour. Verify the schedule and retention locally before release.
