import { expect, it } from 'vitest'
import { accuracyRing, distance, search, sfax, nextStop } from './network'
import { demo } from './demo'
it.each([
  ['d1', 'garden'],
  ['مرجان', 'garden'],
  ['etoiles', 'palm'],
  ['star library', 'palm'],
  ['اللّوز', 'garden'],
])('matches %s across languages', (term, id) => {
  expect(search(demo, term).lines.map((l) => l.id)).toEqual([id])
})
it('shows both lines at a transfer', () => expect(search(demo, 'Moon Gate').lines).toHaveLength(2))
it('computes metres and closes the accuracy polygon', () => {
  const ring = accuracyRing(sfax, 50)
  expect(ring[0]).toEqual(ring.at(-1))
  expect(distance(sfax, ring[0]!)).toBeCloseTo(50, 0)
})
it('uses direction to choose the next stop and rejects off-route fixes', () => {
  expect(nextStop(demo.lines[0]!, demo.fixes[0]!.point, demo.stops)?.id).toBe('c')
  expect(nextStop(demo.lines[0]!, [0, 0], demo.stops)).toBeUndefined()
})
it('finds an assigned bus by name even after the live marker is removed', () => {
  const bus = {
    id: 'vehicle',
    route: 'garden',
    name: 'Étoile 42',
    returned: '2026-01-02T12:00:00Z',
    elapsed: 1650,
  }
  const results = search({ ...demo, fixes: [], buses: [bus] }, 'etoile 42')
  expect(results.buses).toEqual([bus])
  expect(results.lines.map((l) => l.id)).toEqual(['garden'])
})
