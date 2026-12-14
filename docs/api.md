# Service contracts

The web shell uses a Next.js server action for language changes. It accepts only `ar`, `fr` and `en`. The preference is stored in a first-party cookie for one year.

The planned position interface takes a vehicle UUID, trip UUID, latitude, longitude, heading in degrees, speed in km/h, accuracy in metres, UTC recording time and source. Authorization must derive from the verified session. Clients must never assign a driver ID or publish a live fix directly. Return a safe rejection reason without a stack trace. See [security](security.md).
