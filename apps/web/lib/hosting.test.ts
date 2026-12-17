import { expect, it } from 'vitest'
import { hostingOrigin } from './hosting'
const production = {
  NETLIFY: 'true',
  CONTEXT: 'production',
  URL: 'https://example.netlify.app/',
  NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
}
it('keeps local builds independent of hosted credentials', () => {
  expect(hostingOrigin({ DEMO_MODE: 'true' })).toBeUndefined()
})
it('uses the production site for authentication callbacks', () => {
  expect(hostingOrigin(production)).toBe('https://example.netlify.app')
  expect(hostingOrigin({ ...production, APP_URL: 'https://bus.example.org' })).toBe(
    'https://bus.example.org',
  )
  expect(
    hostingOrigin({
      ...production,
      NETLIFY: undefined,
      VERCEL_ENV: 'production',
      VERCEL_PROJECT_PRODUCTION_URL: 'bus.vercel.app',
      VERCEL_URL: 'preview.vercel.app',
    }),
  ).toBe('https://bus.vercel.app')
})
it.each([
  { DEMO_MODE: 'true' },
  { APP_URL: 'http://localhost:3000' },
  { APP_URL: 'https://bus.example.org/path' },
  { NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321' },
  { NEXT_PUBLIC_SUPABASE_URL: undefined },
  { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'invalid' },
  { NEXT_PUBLIC_TILE_URL: 'http://tiles.example.org/{z}/{x}/{y}.png' },
])('rejects unsafe or incomplete production settings %#', (override) => {
  expect(() => hostingOrigin({ ...production, ...override })).toThrow()
})
