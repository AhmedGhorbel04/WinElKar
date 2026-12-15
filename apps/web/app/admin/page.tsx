import { pages } from '@/lib/pages'
import { requireAdmin } from '@/lib/session'
import { Dashboard } from './dashboard'
import { Language } from '@/components/language'
import { getLocale, getTranslations } from 'next-intl/server'
import Link from 'next/link'

export default async function Admin() {
  const { db } = await requireAdmin()
  const t = await getTranslations()
  const locale = await getLocale()
  const [
    users,
    drivers,
    cities,
    operators,
    vehicles,
    stops,
    routes,
    order,
    shapes,
    assignments,
    trips,
    positions,
    reports,
    audit,
  ] = await Promise.all([
    pages((a, b) =>
      db
        .from('profiles')
        .select('id,display_name,role,created_at')
        .order('created_at', { ascending: false })
        .order('id')
        .range(a, b),
    ),
    pages((a, b) => db.from('drivers').select('id,status,created_at').order('id').range(a, b)),
    db.from('city_points').select('*'),
    db.from('transport_operators').select('id,name'),
    pages((a, b) =>
      db.from('vehicles').select('id,operator_id,code,active').order('id').range(a, b),
    ),
    pages((a, b) => db.from('station_points').select('*').order('id').range(a, b)),
    pages((a, b) => db.from('routes').select('*').order('number').order('id').range(a, b)),
    pages((a, b) =>
      db
        .from('route_stops')
        .select('route_id,stop_id,position')
        .order('position')
        .order('route_id')
        .range(a, b),
    ),
    pages((a, b) => db.from('route_lines').select('*').order('route_id').range(a, b)),
    pages((a, b) =>
      db
        .from('driver_assignments')
        .select('*')
        .order('created_at', { ascending: false })
        .order('id')
        .range(a, b),
    ),
    db.from('trips').select('*').order('started_at', { ascending: false }),
    pages((a, b) =>
      db
        .from('live_positions')
        .select('vehicle_id,route_id,recorded_at,source')
        .order('vehicle_id')
        .range(a, b),
    ),
    db
      .from('reports')
      .select('id,body,created_at,resolved')
      .order('created_at', { ascending: false }),
    db.from('audit_logs').select('*').order('created_at', { ascending: false }),
  ])
  if (
    [
      users,
      drivers,
      cities,
      operators,
      vehicles,
      stops,
      routes,
      order,
      shapes,
      assignments,
      trips,
      positions,
      reports,
      audit,
    ].some((r) => r.error)
  )
    throw Error('Dashboard unavailable')
  const rows = {
    user: users.data!,
    review: drivers.data!,
    city: cities.data!,
    operator: operators.data!,
    vehicle: vehicles.data!,
    stop: stops.data!,
    route: routes.data!.map((l) => ({
      ...l,
      stops: order.data!.filter((s) => s.route_id === l.id).map((s) => s.stop_id),
      shape: JSON.stringify(shapes.data!.find((s) => s.route_id === l.id)?.shape) ?? '',
    })),
    assign: assignments.data!,
    trip: trips.data!,
    fleet: positions.data!.map((p) => ({ ...p, id: p.vehicle_id })),
    resolve: reports.data!,
    audit: audit.data!,
  }
  return (
    <main className="mx-auto max-w-7xl space-y-5 p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/account" className="font-bold text-primary">
          WinElKar · {t('profile')}
        </Link>
        <Language />
      </header>
      <Dashboard locale={locale} rows={rows} />
    </main>
  )
}
