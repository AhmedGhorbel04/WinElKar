import { expect, it } from 'vitest'
import { demo } from './demo'
import { freshness } from './tracking'
import { simulate } from './simulation'
import { distance } from './network'
const fix = { ...demo.fixes[0]!, simulated: false, recorded: new Date(0).toISOString() }
it.each([
  [0, 'live'],
  [30, 'live'],
  [31, 'delayed'],
  [120, 'delayed'],
  [121, 'stale'],
  [300, 'offline'],
] as const)('classifies %i seconds', (seconds, state) => {
  expect(freshness(fix, seconds * 1000)).toBe(state)
})
it('keeps simulated fixes distinct and handles missing timestamps', () => {
  expect(freshness(demo.fixes[0]!, 0)).toBe('simulated')
  expect(freshness({ ...fix, recorded: '' }, 0)).toBe('offline')
  expect(freshness(fix, 5000, { live: 3, delayed: 6, offline: 10 })).toBe('delayed')
})
it('moves both lines at the configured speed, waits at stops and terminates', () => {
  for (const line of demo.lines) {
    const sample = (seconds: number, traffic = false) =>
      simulate(line, demo.stops, seconds, 36, traffic)
    expect(distance(sample(0).point, sample(10).point)).toBeCloseTo(100, -1)
    const secondSegment = distance(line.path[0]!, line.path[1]!) / 10 + 2
    expect(sample(secondSegment, true).speed).toBe(9)
    const samples = Array.from({ length: 400 }, (_, i) => sample(i))
    const start = samples.findIndex((p) => p.speed === 0)
    const pause = samples.slice(start, start + 16).filter((p) => p.speed === 0)
    expect(pause).toHaveLength(15)
    expect(pause[0]?.point).toEqual(demo.stops.find((s) => s.id === line.stops[1])?.point)
    expect(sample(10000).point).toEqual(line.path.at(-1))
  }
})
