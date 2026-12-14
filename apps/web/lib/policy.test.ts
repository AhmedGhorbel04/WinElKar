import { expect, it } from 'vitest'
import { contentPolicy } from './policy'
it('scopes production scripts to per-request nonces', () => {
  const policy = contentPolicy(
    'test',
    false,
    'https://demo.supabase.co',
    'https://tiles.example.org/{z}/{x}/{y}.png',
  )
  expect(policy).toContain("'nonce-test'")
  expect(policy).toContain("frame-ancestors 'none'")
  expect(policy).not.toContain('unsafe-eval')
  expect(policy).toContain(
    "connect-src 'self' https://demo.supabase.co wss://demo.supabase.co https://tiles.example.org",
  )
})
it('connects to local realtime over ws', () => {
  expect(contentPolicy('test', true, 'http://127.0.0.1:54321')).toContain('ws://127.0.0.1:54321')
})
