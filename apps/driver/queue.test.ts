import { it, expect } from 'vitest'
import { enqueue, authorized, pending, interval, type Point } from './queue'
const sample = {
  timestamp: 5000,
  coords: { latitude: 34, longitude: 10, accuracy: 5, speed: 10, heading: 180 },
}
it('keeps only six ordered recent samples and converts speed to km/h', () => {
  let points: Point[] = []
  for (let i = 0; i < 10; i++)
    points = enqueue(points, { ...sample, timestamp: 5000 + i * 1000 }, 0, 14000)
  expect(points).toHaveLength(6)
  expect(points[0]?.at).toBe(9000)
  expect(points[0]?.speed).toBe(36)
  expect(enqueue(points, sample, 0, 14000)).toBe(points)
  expect(pending(points, 134000)).toHaveLength(0)
})
it('excludes cached pre-trip, future and poor fixes', () => {
  expect(enqueue([], sample, 6000, 7000)).toEqual([])
  expect(enqueue([], { ...sample, timestamp: 14000 }, 0, 7000)).toEqual([])
  for (const accuracy of [null, 101, -1, NaN])
    expect(enqueue([], { ...sample, coords: { ...sample.coords, accuracy } }, 0, 7000)).toEqual([])
})
it('limits offline operation and stationary updates', () => {
  expect(authorized(200000, 0, 119999)).toBe(true)
  expect(authorized(200000, 0, 120000)).toBe(false)
  expect(authorized(1000, 0, 1000)).toBe(false)
  expect(authorized(1000, 20, 19)).toBe(false)
  expect(interval(0)).toBe(30000)
  expect(interval(30)).toBe(10000)
})
