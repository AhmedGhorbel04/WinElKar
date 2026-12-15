import { expect, it } from 'vitest'
import { demo } from './demo'
import { arrival, duration, journeys } from './journey'
const line = demo.lines[0]!,
  moon = demo.stops[2]!,
  now = Date.now()
const fix = { ...demo.fixes[0]!, recorded: new Date(now).toISOString(), simulated: false }
it('uses ordered stops and prioritizes a direct ride', () => {
  expect(journeys(demo.lines, 'a', 'd')[0]?.[0]?.via).toEqual(['b', 'c'])
  expect(journeys(demo.lines, 'd', 'a')).toEqual([])
  expect(journeys(demo.lines, 'c', 'c')).toEqual([])
})
it('transfers at Moon Gate and includes walking in the estimate', () => {
  const legs = journeys(demo.lines, 'a', 'f')[0]!
  expect(legs.map((l) => [l.line.number, l.from, l.to])).toEqual([
    ['D1', 'a', 'c'],
    ['D2', 'c', 'f'],
  ])
  expect(duration(legs, demo.stops, 750)).toBe(duration(legs, demo.stops, 0)! + 10)
})
it('returns an arrival window only for a credible approach', () => {
  const estimate = arrival(fix, line, moon, demo.stops, now)!
  expect(estimate[0]).toBeGreaterThan(0)
  expect(estimate[1]).toBeGreaterThan(estimate[0]!)
  expect(arrival(fix, line, demo.stops[0]!, demo.stops, now)).toBeUndefined()
  for (const change of [
    { heading: 310 },
    { accuracy: 99 },
    { speed: 0 },
    { heading: null },
    { recorded: '' },
    { point: [0, 0] as [number, number] },
    { recorded: new Date(now - 121000).toISOString() },
  ]) {
    expect(arrival({ ...fix, ...change }, line, moon, demo.stops, now)).toBeUndefined()
  }
})
