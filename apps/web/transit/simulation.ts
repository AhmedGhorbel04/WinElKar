import type { Line, Point, Stop } from './network'

// Follow the polyline once. Stay at the terminus instead of teleporting to the origin.
export function simulate(line: Line, stops: Stop[], seconds: number, kmh: number, traffic = false) {
  const radians = Math.PI / 180
  let heading = 0
  for (let i = 1; i < line.path.length; i++) {
    const [x, y] = line.path[i - 1]!
    const end = line.path[i]!
    const dx = end[0] - x,
      dy = end[1] - y
    const east = dx * Math.cos(y * radians)
    heading = (360 + Math.atan2(east, dy) / radians) % 360
    const speed = traffic && i % 2 === 0 ? kmh / 4 : kmh
    const duration = (Math.hypot(east, dy) * 111320 * 3.6) / speed
    if (seconds < duration) {
      const fraction = seconds / duration
      const point: Point = [x + dx * fraction, y + dy * fraction]
      return { point, heading, speed }
    }
    seconds -= duration
    if (stops.some((s) => s.point[0] === end[0] && s.point[1] === end[1])) {
      if (seconds < 15) return { point: end, heading, speed: 0 }
      seconds -= 15
    }
  }
  return { point: line.path.at(-1)!, heading, speed: 0 }
}
