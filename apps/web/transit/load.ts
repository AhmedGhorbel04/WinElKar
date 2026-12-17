import { pages } from '@/lib/pages'
import 'server-only'
import { columns, position } from './tracking'
import { previewEnabled } from '@/lib/preview'
import { z } from 'zod'
import type { requireAccount } from '@/lib/session'
import { empty, type Network } from './network'

const shape = z.object({
  type: z.literal('LineString'),
  coordinates: z.array(z.tuple([z.number(), z.number()])),
})
type Client = Awaited<ReturnType<typeof requireAccount>>['db']
export async function getNetwork(db: Client): Promise<Network> {
  const { data: city, error } = await db
    .from('cities')
    .select('id')
    .ilike('name_fr', 'Sfax')
    .limit(1)
    .maybeSingle()
  if (error) throw new Error('city')
  if (!city) return empty
  const [stations, routes] = await Promise.all([
    pages((a, b) =>
      db.from('station_points').select('*').eq('city_id', city.id).order('id').range(a, b),
    ),
    db
      .from('routes')
      .select('*')
      .eq('city_id', city.id)
      .eq('active', true)
      .order('number')
      .limit(250),
  ])
  if (stations.error || routes.error) throw new Error('network')
  const stops = stations.data.flatMap((s) =>
    s.id && s.name_ar && s.name_fr && s.name_en && s.longitude != null && s.latitude != null
      ? [
          {
            id: s.id,
            names: { ar: s.name_ar, fr: s.name_fr, en: s.name_en },
            point: [s.longitude, s.latitude] as [number, number],
          },
        ]
      : [],
  )
  const ids = routes.data.map((l) => l.id)
  if (!ids.length) return { ...empty, stops }
  const allowSimulation =
    previewEnabled() &&
    ['127.0.0.1', 'localhost'].includes(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname)
  const live = db.from('live_positions').select(columns).in('route_id', ids)
  const [shapes, sequence, positions, directory] = await Promise.all([
    db.from('route_lines').select('*').in('route_id', ids),
    pages((a, b) =>
      db
        .from('route_stops')
        .select('route_id,position,stop_id')
        .in('route_id', ids)
        .order('position')
        .order('route_id')
        .range(a, b),
    ),
    allowSimulation ? live : live.neq('source', 'simulator'),
    db.rpc('bus_directory', { city: city.id }),
  ])
  if (directory.error || shapes.error || sequence.error || positions.error)
    throw new Error('routes')
  return {
    demo: false,
    city: city.id,
    buses: directory.data ?? [],
    stops,
    lines: routes.data.map((l) => ({
      id: l.id,
      number: l.number,
      names: { ar: l.name_ar, fr: l.name_fr, en: l.name_en },
      destination: l.destination,
      direction: l.direction,
      stops: sequence.data.filter((s) => s.route_id === l.id).map((s) => s.stop_id),
      path:
        shape.safeParse(shapes.data.find((s) => s.route_id === l.id)?.shape).data?.coordinates ??
        [],
    })),
    allowSimulation,
    fixes: positions.data.map(position),
  }
}
