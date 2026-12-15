export type Sample = {
  timestamp: number
  coords: {
    latitude: number
    longitude: number
    accuracy: number | null
    heading: number | null
    speed: number | null
  }
}
export type Point = {
  at: number
  lat: number
  lon: number
  accuracy: number
  heading: number
  speed: number
}
export function enqueue(points: Point[], sample: Sample, started: number, now: number) {
  const { timestamp: at, coords: c } = sample
  const last = points.at(-1)
  if (
    !Number.isFinite(at) ||
    at < started ||
    at > now + 5000 ||
    at <= now - 120000 ||
    (last && at <= last.at) ||
    !Number.isFinite(c.latitude) ||
    !Number.isFinite(c.longitude) ||
    Math.abs(c.latitude) > 90 ||
    Math.abs(c.longitude) > 180 ||
    c.accuracy == null ||
    !Number.isFinite(c.accuracy) ||
    c.accuracy < 0 ||
    c.accuracy > 100
  )
    return points
  const speed = Math.max(0, c.speed ?? 0) * 3.6
  const heading = Math.max(0, c.heading ?? 0)
  if (!Number.isFinite(speed) || speed > 150 || !Number.isFinite(heading) || heading >= 360)
    return points
  return [
    ...points,
    { at, lat: c.latitude, lon: c.longitude, accuracy: c.accuracy, heading, speed },
  ].slice(-6)
}
export function pending(points: Point[], now: number) {
  return points.filter((p) => now - p.at < 120000)
}
export function authorized(expires: number, lastContact: number, now: number) {
  return now < expires && now >= lastContact && now - lastContact < 120000
}
export function interval(speed: number) {
  return speed < 2 ? 30000 : 10000
}
