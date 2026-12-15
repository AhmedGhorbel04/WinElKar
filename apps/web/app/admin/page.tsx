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
    db
      .from('profiles')
      .select('id,display_name,role,created_at')
      .order('created_at', { ascending: false }),
    db.from('drivers').select('id,status,created_at'),
    db.from('city_points').select('*'),
    db.from('transport_operators').select('id,name'),
    db.from('vehicles').select('id,operator_id,code,active'),
    db.from('station_points').select('*'),
    db.from('routes').select('*').order('number'),
    db.from('route_stops').select('route_id,stop_id,position').order('position'),
    db.from('route_lines').select('*'),
    db.from('driver_assignments').select('*').order('created_at', { ascending: false }),
    db.from('trips').select('*').order('started_at', { ascending: false }),
    db.from('live_positions').select('vehicle_id,route_id,recorded_at,source'),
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
