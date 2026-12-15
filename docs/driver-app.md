# WinElKar Driver

The Expo SDK 55 app lives in `apps/driver`. It supports Arabic, French and English. Start and end trips only while parked. Drivers should never operate the phone while moving.

## Configure a development build

Use Node 22.16 and pnpm 10.34.10. Run `pnpm install --frozen-lockfile` in the repository root. Apply the migrations through `20261215200000_driver.sql` in an isolated Supabase test project. Use fictional routes and dedicated test accounts. Never transmit real driver locations without consent and operator authorization.

Create an ignored `apps/driver/.env.local` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Use an HTTPS endpoint reachable from the test device and the matching publishable key. Public Expo variables are bundled into the app. Never include an admin key. The device's localhost addresses the device itself. Use a trusted HTTPS development endpoint for local testing.

An owner must provision a confirmed account, set its profile role to DRIVER, approve its driver record and assign a vehicle and route from the same operator. Both must be active and the assignment must be current. Simulator pairs are excluded. Sign in with the account email and password.

- Android requires Android Studio, a compatible JDK and Android SDK. Start an emulator or connect a development device, then run `pnpm --filter @winelkar/driver android`.
- On macOS with Xcode, run `pnpm --filter @winelkar/driver ios --device` to select the iPhone. Configure Apple signing and trust the development profile. Distribution and some capabilities may require paid Apple membership. No purchase is needed for the JavaScript checks.
- Subsequent Metro sessions use `pnpm --filter @winelkar/driver start`. Rebuild the development client after native plugin or permission changes. Expo Go does not provide the necessary background location environment.
- Run `EXPO_OFFLINE=1 pnpm --filter @winelkar/driver bundle` to export both Hermes bundles. This checks JavaScript packaging. Native compilation, installation, signing and background behavior require separate validation.

## Trip lifecycle

The app uses the authenticated RPCs `driver_duties()`, `start_trip(assignment)`, `ingest_position(fix)` and `end_trip(trip)`. A passenger gets no duties. Only the assigned approved driver may start. Database uniqueness prevents overlapping open trips for either a vehicle or a driver. A driver can close their own open trip after losing approval. Closing removes the passenger marker.

Start requires foreground and background permissions, an explicit confirmation and an authorized trip. If tracking fails after trip creation, use Resume or End while parked. The phone stores its session and a maximum of six pending samples in Expo SecureStore. It targets ten seconds between moving transmissions and thirty when stationary. The OS controls callback frequency. On reconnect, the newest valid fix replaces older queued samples so a stale backlog does not move the bus backwards.

Tracking stops on the next check after permission loss, assignment expiry, server rejection of authorization or two minutes without confirmation. Resume requires a fresh server check. Ending offline clears queued locations and stops GPS locally. Keep the app open or reopen it with connectivity to retry closure. Confirm that the trip disappears before signing out.

## Device acceptance checklist

1. On a parked device, deny foreground permission, then deny background access. Confirm no new trip or GPS transmission. On Android 11 and later, grant background access separately in Settings. Verify the ongoing foreground service notification. On iOS check Always access and the background indicator. Allow Once can require a Settings change before background permission succeeds.
2. Start a trip and verify the correct route, bus, trip ID, duration, last transmission and passenger marker. Simulate an Android GPS path in emulator Extended Controls. Check movement and stops. An emulator cannot reproduce power management or radio conditions.
3. Disconnect for a minute. Verify the queue stays bounded, reconnect and check the latest fix. Repeat for more than two minutes and verify tracking stops. End offline and verify no queued location is sent after closure.
4. Test lock screen, app switching, battery saver, permission revocation, logout and process termination on physical Android and iOS devices. Confirm the active marker clears on end. Verify no uploads before start or after end. Neither OS guarantees delivery after suspension or force quit. Record OS versions and observed gaps without logging credentials or coordinates.
