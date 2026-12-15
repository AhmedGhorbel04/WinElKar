import { setTimeout as wait } from 'node:timers/promises'
import { demo } from '../web/transit/demo.ts'
import { simulate } from '../web/transit/simulation.ts'

const dry = process.argv.includes('--dry-run')
const interval = Number(process.env.INTERVAL_SECONDS ?? 10)
const fault = process.env.FAULT ?? 'none'
if (
  !Number.isFinite(interval) ||
  interval < 3 ||
  interval > 120 ||
  !['none', 'traffic', 'disconnect', 'accuracy', 'stale'].includes(fault)
)
  throw Error('Check INTERVAL_SECONDS and FAULT')
const buses = dry
  ? demo.lines.map((line, i) => ({ route: line.id, speed: 25 + i * 10 }))
  : JSON.parse(process.env.DEMO_BUSES || '[]')
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
if (
  !Array.isArray(buses) ||
  !buses.length ||
  buses.some(
    (b) =>
      !demo.lines.some((l) => l.id === b.route) ||
      !Number.isFinite(b.speed) ||
      b.speed <= 0 ||
      b.speed > 100 ||
      (!dry && (!key || !b.token || !b.vehicle_id || !b.trip_id)),
  )
)
  throw Error('Configure local demo sessions as described in docs/tracking.md')
const start = Date.now()
async function send(bus, tick) {
  const seconds = dry ? tick * interval : (Date.now() - start) / 1000
  const line = demo.lines.find((l) => l.id === bus.route)
  const { point, heading, speed } = simulate(
    line,
    demo.stops,
    seconds,
    bus.speed,
    fault === 'traffic',
  )
  const faulty = tick % 10 >= 3 && tick % 10 <= 5
  if (faulty && fault === 'disconnect') return console.log(line.number, 'disconnected')
  const fix = {
    vehicle_id: bus.vehicle_id,
    trip_id: bus.trip_id,
    longitude: point[0],
    latitude: point[1],
    speed_kmh: speed,
    heading,
    accuracy_m: faulty && fault === 'accuracy' ? 250 : 8,
    source: 'simulator',
    recorded_at: new Date(Date.now() - (faulty && fault === 'stale' ? 180000 : 0)).toISOString(),
  }
  if (dry) return console.log(line.number, tick, speed, 'km/h', fix.accuracy_m, 'm')
  const response = await fetch('http://127.0.0.1:54321/rest/v1/rpc/ingest_position', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + bus.token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fix }),
  })
  if (!response.ok) throw Error('Local RPC returned ' + response.status)
  const result = await response.json()
  console.log(line.number, result)
  if (
    result !== 'accepted' &&
    !(
      faulty &&
      ((fault === 'accuracy' && result === 'invalid') ||
        (fault === 'stale' && result === 'timestamp'))
    )
  )
    throw Error('Unexpected fix rejection')
}
for (let i = 0; ; i++) {
  await Promise.all(buses.map((bus) => send(bus, i)))
  if (process.argv.includes('--once') || (dry && i === 9)) break
  if (!dry) await wait(interval * 1000)
}
