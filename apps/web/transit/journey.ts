import { project, type Fix, type Line, type Stop } from './network'
import { thresholds } from './tracking'

export type Leg = { line: Line; from: string; to: string; via: string[] }
function leg(line: Line, from: string, to: string): Leg | undefined {
  const start = line.stops.indexOf(from)
  const end = line.stops.indexOf(to, start + 1)
  if (start < 0 || end <= start) return
  return { line, from, to, via: line.stops.slice(start + 1, end) }
}
export function journeys(lines: Line[], from: string, to: string): Leg[][] {
  if (!from || !to || from === to) return []
  const starts = lines.filter((l) => l.stops.includes(from))
  const direct = starts.flatMap((l) => {
    const part = leg(l, from, to)
    return part ? [[part]] : []
  })
  if (direct.length) return direct
  const transfers = new Map<string, Leg[]>()
  for (const l of lines) {
    const end = l.stops.indexOf(to)
    if (end < 1) continue
    for (const id of l.stops.slice(0, end)) {
      const part = leg(l, id, to)
      if (part) transfers.set(id, [...(transfers.get(id) ?? []), part])
    }
  }
  const options: Leg[][] = []
  for (const line of starts)
    for (const id of line.stops.slice(line.stops.indexOf(from) + 1)) {
      const first = leg(line, from, id)
      if (first)
        for (const second of transfers.get(id) ?? []) {
          if (first.line.id !== second.line.id) options.push([first, second])
        }
    }
  return options.sort((a, b) => count(a) - count(b)).slice(0, 8)
}
function count(legs: Leg[]) {
  return legs.reduce((n, l) => n + l.via.length, 0)
}
export function duration(legs: Leg[], stops: Stop[], walk: number) {
  const byId = new Map(stops.map((s) => [s.id, s]))
  let minutes = walk / 75 + (legs.length - 1) * 5
  for (const part of legs) {
    const a = byId.get(part.from),
      b = byId.get(part.to)
    if (!a || !b || part.line.path.length < 2) return
    const start = project(part.line, a.point),
      end = project(part.line, b.point)
    if (start.offset > 100 || end.offset > 100 || end.along <= start.along) return
    minutes += (end.along - start.along) / 300 + part.via.length * 0.4
  }
  return Math.ceil(minutes)
}
export function arrival(fix: Fix, line: Line, target: Stop, stops: Stop[], now: number) {
  const age = (now - Date.parse(fix.recorded)) / 1000
  if (
    !Number.isFinite(age) ||
    age < -5 ||
    age > thresholds.delayed ||
    fix.route !== line.id ||
    !line.stops.includes(target.id) ||
    line.path.length < 2 ||
    !fix.speed ||
    fix.speed < 3 ||
    fix.heading == null ||
    (fix.accuracy ?? 0) > 60
  )
    return
  const here = project(line, fix.point),
    end = project(line, target.point)
  if (
    here.offset > 100 ||
    end.offset > 100 ||
    Math.abs(((fix.heading - here.heading + 540) % 360) - 180) > 90
  )
    return
  const position = fix.progress ?? here.along
  const meters = end.along - position
  if (meters <= 0) return
  const speed = fix.recent ?? fix.speed
  if (speed < 3) return
  const dwell =
    line.stops.slice(0, line.stops.indexOf(target.id)).filter((id) => {
      const stop = stops.find((s) => s.id === id)
      return stop && project(line, stop.point).along > position
    }).length * 24
  const seconds = (meters * 3.6) / speed + dwell - age
  if (seconds <= 0) return
  const margin = age > thresholds.live ? 0.5 : 0.25
  return [
    Math.max(1, Math.floor((seconds * (1 - margin)) / 60)),
    Math.max(2, Math.ceil((seconds * (1 + margin)) / 60)),
  ]
}
