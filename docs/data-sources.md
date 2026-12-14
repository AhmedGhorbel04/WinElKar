# Sfax transport data

Catalog review on 14 December 2026 found static data. No current official SORETRAS GTFS or real-time endpoint was verified.

| Source                                                                                                                                 | Catalog evidence                                 | Use                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------- |
| [National station inventory](https://catalog.data.gov.tn/fr/dataset/positions-geographiques-des-stations-du-reseau-bus-de-la-soretras) | CSV and XLSX, OTL, resource update 12 March 2023 | Check coordinates, stop IDs and availability with the operator |
| [Transport ministry regional lines](https://catalogue-data.transport.tn/fr/dataset/les-lignes-regionales-de-soretras)                  | CSV, OTL, listing updated 25 January 2026        | Check coverage and service dates                               |
| [SORETRAS catalog](https://catalog.data.gov.tn/producteurs-de-donnees/societe-regionale-de-transport-de-sfax-soretras)                 | Schedules and selected itineraries               | Confirm revision and license per resource                      |

No catalog data ships with this review. Verify attribution and redistribution terms before import. Record retrieval date, publisher, license, checksum, service dates and rejected rows. Keep fictional fixtures explicitly marked DEMO.

For [GTFS Schedule](https://gtfs.org/documentation/schedule/reference/), stage agency, stops, routes, trips, stop_times, shapes, calendar and calendar_dates text files. Check references, coordinate bounds, stop order, service exceptions and after-midnight times before transactional import. Reject ambiguous direction or missing provenance.

Display [OpenStreetMap attribution](https://www.openstreetmap.org/copyright) and provider attribution. Check the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) before choosing a provider. Avoid prefetching tiles or assuming unrestricted capacity.
