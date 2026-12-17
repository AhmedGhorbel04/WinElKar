# Passenger tools

On the local demo choose English and Plan trip. Travel from Almond Garden to Star Library. The D1 to D2 transfer is at Moon Gate. Try the reverse trip to check that the planner respects direction. From a live location the planner uses the closest stop, with straight-line walking distance. It searches ordered stop lists for direct routes first and then a single shared-stop transfer. It does not check sidewalks, accessibility or service frequency.

The total is a planning estimate. It assumes a walking pace of 75 m/min, 18 km/h on board, 24 seconds per intermediate stop and five minutes per transfer. Service waits are excluded. A missing shape or reversed geometry suppresses the estimate.

Vehicle arrival windows use PostGIS distance along the direction of travel, the recent speed average, dwell time and fix age. The demo projects each fix locally. The initial uncertainty is 25 percent and doubles after 30 seconds. No estimate is shown after 120 seconds, below 3 km/h, with accuracy worse than 60 m, beyond 100 m from the route, against the route heading or past the target. Loops and self-intersections can make progress ambiguous. No verified local timetable is currently linked to live trips.

Use the star on a line or stop. Demo favorites stay in this browser. Authenticated favorites belong to the account. Report a problem is available below the results on the signed-in map. Avoid personal details. Reports are private to the submitter and MFA administrators, with five submissions per ten minutes. Administrators can mark reports resolved.

## Bus search and last return

Search **All** by the public bus name or code. Active vehicles remain searchable against their current or most recent active line after a trip ends. The display uses Tunisian local time and hours, minutes and seconds. It shows no recorded return until the GPS evidence is sufficient.

For a local test in Chromium, use DevTools → More tools → Sensors on the driver tab. Choose a test route whose first stop is at latitude 34.7400, longitude 10.7600. Set that location before starting, then refresh the simulated position after starting. Wait for a GPS update. Move to latitude 34.7423 with the same longitude after at least 12 seconds, wait for an update, then return to the first point after another 12 seconds. Check the passenger page and end the trip.

The calculation uses fixes with reported accuracy of 50 m or better. A visit within 75 m of the first ordered stop, movement at least 200 m away, and another visit within 75 m in the same trip constitute a return. Duration runs from the last fix near the stop before departure to the first fix back. Repeated parked updates do not reset the recorded return. This estimate cannot establish whether the bus served every stop. Movement across separate trips and simulator-source records do not count.
