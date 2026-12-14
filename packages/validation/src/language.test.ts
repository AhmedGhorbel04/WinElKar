import { expect, it } from 'vitest'
import { preferredLanguage } from './index'
it.each([
  ['en', 'ar', 'en'],
  ['xx', 'fr-FR', 'fr'],
  [undefined, 'fr;q=0.3,en-US;q=0.8', 'en'],
  [undefined, 'fr;q=0', 'ar'],
  [undefined, 'de', 'ar'],
])('uses preference %s or browser %s', (saved, header, expected) =>
  expect(preferredLanguage(saved, header)).toBe(expected),
)
