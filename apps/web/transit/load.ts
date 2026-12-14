import 'server-only'
import { z } from 'zod'
import type { requireAccount } from '@/lib/session'
import { empty, type Network, type Fix } from './network'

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
    db.from('station_points').select('*').eq('city_id', city.id).limit(1000),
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
  const [shapes, sequence, positions] = await Promise.all([
    db.from('route_lines').select('*').in('route_id', ids),
    db
      .from('route_stops')
      .select('route_id,position,stop_id')
      .in('route_id', ids)
      .order('position'),
    db
      .from('live_positions')
      .select('vehicle_id,route_id,latitude,longitude,speed_kmh,recorded_at,heading,source')
      .in('route_id', ids)
      .neq('source', 'simulator'),
  ])
  if (shapes.error || sequence.error || positions.error) throw new Error('routes')
  return {
    demo: false,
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
    fixes: positions.data.map((p): Fix => ({
      id: p.vehicle_id,
      route: p.route_id,
      point: [p.longitude, p.latitude],
      heading: p.heading,
      speed: p.speed_kmh,
      recorded: p.recorded_at,
      simulated: false,
    })),
  }
}
