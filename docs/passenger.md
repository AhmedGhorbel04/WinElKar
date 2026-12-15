# Passenger tools

On the local demo choose English and Plan trip. Travel from Almond Garden to Star Library. The D1 to D2 transfer is at Moon Gate. Try the reverse trip to check that the planner respects direction. From a live location the planner uses the closest stop, with straight-line walking distance. It searches ordered stop lists for direct routes first and then a single shared-stop transfer. It does not check sidewalks, accessibility or service frequency.

The total is a planning estimate. It assumes a walking pace of 75 m/min, 18 km/h on board, 24 seconds per intermediate stop and five minutes per transfer. Service waits are excluded. A missing shape or reversed geometry suppresses the estimate.

Vehicle arrival windows use PostGIS distance along the direction of travel, the recent speed average, dwell time and fix age. The demo projects each fix locally. The initial uncertainty is 25 percent and doubles after 30 seconds. No estimate is shown after 120 seconds, below 3 km/h, with accuracy worse than 60 m, beyond 100 m from the route, against the route heading or past the target. Loops and self-intersections can make progress ambiguous. No verified local timetable is currently linked to live trips.

Use the star on a line or stop. Demo favorites stay in this browser. Authenticated favorites belong to the account. Report a problem is available below the results on the signed-in map. Avoid personal details. Reports are private to the submitter and MFA administrators, with five submissions per ten minutes. Administrators can mark reports resolved.
