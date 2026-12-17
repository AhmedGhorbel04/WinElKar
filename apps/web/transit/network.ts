import type { Language } from '@winelkar/validation'

export type Point = [longitude: number, latitude: number]
export type Stop = { id: string; names: Record<Language, string>; point: Point }
export type Line = {
  id: string
  number: string
  names: Record<Language, string>
  destination: string
  direction: string
  stops: string[]
  path: Point[]
}
export type Fix = {
  id: string
  route: string
  point: Point
  heading: number | null
  recorded: string
  accuracy?: number
  recent?: number | null
  progress?: number | null
  simulated: boolean
  speed: number | null
}
export type BusInfo = {
  id: string
  name: string
  route: string
  returned: string | null
  elapsed: number | null
}
export type Network = {
  city?: string
  buses?: BusInfo[]
  stops: Stop[]
  lines: Line[]
  fixes: Fix[]
  demo: boolean
  allowSimulation?: boolean
}
export const sfax: Point = [10.7603, 34.7406]
export const empty: Network = { stops: [], lines: [], fixes: [], demo: false }
export function distance([lon, lat]: Point, [lon2, lat2]: Point) {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon) * rad) / 2) ** 2
  return Math.round(12742000 * Math.asin(Math.sqrt(Math.min(1, a))))
}
function fold(query: string) {
  return query
    .normalize('NFD')
    .replace(/\p{M}|ـ/gu, '')
    .replace(/[أإآ]/g, 'ا')
    .toLowerCase()
    .trim()
}
export function search(network: Network, query: string) {
  const token = fold(query)
  const matches = (...values: string[]) => values.some((label) => fold(label).includes(token))
  const buses = token ? (network.buses ?? []).filter((b) => matches(b.name)) : []
  const busRoutes = new Set(buses.map((b) => b.route))
  const stations = network.stops.filter((s) => matches(...Object.values(s.names)))
  const stopIds = new Set(stations.map((s) => s.id))
  const lines = network.lines.filter(
    (l) =>
      busRoutes.has(l.id) ||
      matches(l.number, l.destination, ...Object.values(l.names)) ||
      l.stops.some((id) => stopIds.has(id)),
  )
  return { stations, lines, buses }
}
export function accuracyRing([lng, lat]: Point, meters: number): Point[] {
  return Array.from({ length: 65 }, (_, i) => {
    const angle = ((i % 64) * Math.PI) / 32
    return [
      lng + (meters * Math.cos(angle)) / (111320 * Math.max(0.01, Math.cos((lat * Math.PI) / 180))),
      lat + (meters * Math.sin(angle)) / 111320,
    ]
  })
}
export function nextStop(line: Line, fix: Point, stops: Stop[]) {
  const ordered = line.stops.flatMap((id) => stops.filter((s) => s.id === id))
  if (ordered.length < 2 || line.path.length < 2) return
  const locate = (point: Point) => project(line, point)
  const pos = locate(fix)
  if (pos.offset > 100) return
  return ordered.find((stop) => locate(stop.point).along >= pos.along - 5)
}

export function project(line: Line, [x, y]: Point) {
  let along = 0,
    best = Infinity,
    result = 0,
    heading = 0
  for (let i = 1; i < line.path.length; i++) {
    const start = line.path[i - 1]!,
      end = line.path[i]!
    const dx = end[0] - start[0],
      dy = end[1] - start[1]
    const f = Math.min(
      1,
      Math.max(0, ((x - start[0]) * dx + (y - start[1]) * dy) / (dx * dx + dy * dy || 1)),
    )
    const d = distance([x, y], [start[0] + dx * f, start[1] + dy * f])
    const length = distance(start, end)
    if (d < best) {
      best = d
      result = along + length * f
      heading = (360 + (Math.atan2(dx * Math.cos((y * Math.PI) / 180), dy) * 180) / Math.PI) % 360
    }
    along += length
  }
  return { offset: best, along: result, heading }
}
