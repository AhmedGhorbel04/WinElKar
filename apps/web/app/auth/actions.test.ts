import { beforeEach, expect, it, vi } from 'vitest'
import { authenticate, google, logout } from './actions'
const api = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  signInWithOAuth: vi.fn(),
  signOut: vi.fn(),
  getUser: vi.fn(),
  updateUser: vi.fn(),
}))
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error('redirect ' + path)
  },
}))
vi.mock('next-intl/server', () => ({ getLocale: async () => 'fr' }))
vi.mock('@/lib/session', () => ({ database: async () => ({ auth: api }) }))
vi.mock('@/lib/settings', () => ({ appOrigin: () => 'http://localhost:3100' }))
beforeEach(() => {
  vi.resetAllMocks()
  vi.unstubAllEnvs()
})
const email = 'passenger@example.test'
const password = 'x'.repeat(14)
it('only forwards profile fields, never registration roles', async () => {
  api.signUp.mockResolvedValue({ error: null })
  expect(
    await authenticate({ mode: 'register', name: 'Test', email, password, role: 'ADMIN' }),
  ).toBe('sent')
  expect(api.signUp).toHaveBeenCalledWith({
    email,
    password,
    options: {
      data: { display_name: 'Test', language: 'fr' },
      emailRedirectTo: 'http://localhost:3100/auth/callback',
    },
  })
})
it('blocks invalid input before contacting Auth', async () => {
  expect(await authenticate({ mode: 'login', email: 'invalid', password })).toBe('invalid')
  expect(api.signInWithPassword).not.toHaveBeenCalled()
})
it('returns a safe sign-in error', async () => {
  api.signInWithPassword.mockResolvedValue({ error: { message: 'private detail' } })
  expect(await authenticate({ mode: 'login', email, password })).toBe('failed')
})
it('navigates to the map on sign-in', async () => {
  api.signInWithPassword.mockResolvedValue({ error: null })
  await expect(authenticate({ mode: 'login', email, password })).rejects.toThrow('redirect /map')
})
it('ignores user-supplied recovery URLs', async () => {
  api.resetPasswordForEmail.mockResolvedValue({ error: null })
  await authenticate({ mode: 'forgot', email, redirectTo: 'https://example.org' })
  expect(api.resetPasswordForEmail).toHaveBeenCalledWith(email, {
    redirectTo: 'http://localhost:3100/auth/recover',
  })
})
it('prevents unauthenticated password changes', async () => {
  api.getUser.mockResolvedValue({ data: { user: null } })
  expect(await authenticate({ mode: 'reset', password })).toBe('failed')
  expect(api.updateUser).not.toHaveBeenCalled()
})
it('rejects Google requests when the provider is disabled', async () => {
  vi.stubEnv('GOOGLE_AUTH_ENABLED', 'false')
  await expect(google()).rejects.toThrow('redirect /?notice=failed')
  expect(api.signInWithOAuth).not.toHaveBeenCalled()
})
it('sends Google back to the app callback', async () => {
  vi.stubEnv('GOOGLE_AUTH_ENABLED', 'true')
  api.signInWithOAuth.mockResolvedValue({ data: { url: 'https://example.test' }, error: null })
  await expect(google()).rejects.toThrow('redirect https://example.test')
  expect(api.signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: 'http://localhost:3100/auth/callback' },
  })
})
it('signs out the current device', async () => {
  api.signOut.mockResolvedValue({ error: null })
  await expect(logout()).rejects.toThrow('redirect /')
  expect(api.signOut).toHaveBeenCalledWith({ scope: 'local' })
})
