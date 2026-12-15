import type { Fix } from './network'

export const thresholds = { live: 30, delayed: 120, offline: 300 }
export function freshness(fix: Fix, now: number, limits = thresholds) {
  if (fix.simulated) return 'simulated'
  const age = (now - Date.parse(fix.recorded)) / 1000
  if (!Number.isFinite(age) || age < -5 || age >= limits.offline) return 'offline'
  if (age <= limits.live) return 'live'
  if (age <= limits.delayed) return 'delayed'
  return 'stale'
}
export const symbols = { live: '●', delayed: '◷', stale: '⚠', offline: '⊘', simulated: '◇' }

export const columns =
  'vehicle_id,route_id,latitude,longitude,speed_kmh,recent_speed,along_m,accuracy_m,recorded_at,heading,source'
export function position(p: {
  vehicle_id: string
  route_id: string
  longitude: number
  latitude: number
  heading: number | null
  speed_kmh: number | null
  accuracy_m: number
  recent_speed: number | null
  along_m: number | null
  recorded_at: string
  source: string
}): Fix {
  return {
    id: p.vehicle_id,
    route: p.route_id,
    point: [p.longitude, p.latitude],
    heading: p.heading,
    speed: p.speed_kmh,
    accuracy: p.accuracy_m,
    recent: p.recent_speed,
    progress: p.along_m,
    recorded: p.recorded_at,
    simulated: p.source === 'simulator',
  }
}
