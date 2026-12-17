import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { LocationObject } from 'expo-location'
const fake = vi.hoisted(() => ({
  stored: '',
  online: true,
  on: false,
  eligible: true,
  granted: true,
  submit: vi.fn(),
  end: vi.fn(),
}))
vi.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 4,
  getItemAsync: async () => fake.stored,
  setItemAsync: async (_: string, v: string) => {
    fake.stored = v
  },
  deleteItemAsync: async () => {
    fake.stored = ''
  },
}))
vi.mock('expo-location', () => ({
  getCurrentPositionAsync: async () => sample(),
  ActivityType: { AutomotiveNavigation: 1 },
  Accuracy: { High: 1 },
  startLocationUpdatesAsync: async () => {
    fake.on = true
  },
  stopLocationUpdatesAsync: async () => {
    fake.on = false
  },
  hasStartedLocationUpdatesAsync: async () => fake.on,
  getBackgroundPermissionsAsync: async () => ({ granted: fake.granted }),
}))
vi.mock('expo-task-manager', () => ({ defineTask: vi.fn() }))
vi.mock('expo-network', () => ({
  getNetworkStateAsync: async () => ({ isConnected: fake.online }),
}))
vi.mock('@supabase/supabase-js', () => ({
  processLock: vi.fn(),
  createClient: () => ({
    auth: {
      onAuthStateChange: vi.fn(),
      getSession: async () => ({ data: { session: { user: { id: 'owner' } } } }),
    },
    rpc: (name: string, args: unknown) => ({
      abortSignal: async () => {
        if (name === 'driver_duties')
          return {
            data: [
              {
                eligible: fake.eligible,
                trip: 'trip',
                vehicle: 'bus',
                started: new Date(0).toISOString(),
              },
            ],
          }
        if (name === 'end_trip') return fake.end(args)
        return fake.submit(args)
      },
    }),
  }),
}))
beforeEach(() => {
  vi.useFakeTimers()
  vi.stubEnv('EXPO_PUBLIC_SUPABASE_URL', 'https://demo.invalid')
  vi.stubEnv('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
  Object.assign(fake, { on: false, online: true, stored: '', eligible: true, granted: true })
  fake.submit.mockReset().mockReturnValue({ data: 'accepted' })
  fake.end.mockReset().mockReturnValue({ data: true })
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})
const sample = () =>
  ({
    timestamp: Date.now(),
    coords: { latitude: 34, longitude: 10, accuracy: 6, speed: 10, heading: 45 },
  }) as LocationObject
it('requires a matching authorized trip before collecting', async () => {
  const { begin, sync } = await import('./tracker')
  await sync([sample()])
  await expect(begin('other', 'trip')).rejects.toThrow()
  fake.eligible = false
  await expect(begin('owner', 'trip')).rejects.toThrow()
  expect(fake.on).toBe(false)
  expect(fake.submit).not.toHaveBeenCalled()
})
it('reconnects with the newest point then stops on revoked access', async () => {
  const { begin, sync, read } = await import('./tracker')
  await begin('owner', 'trip')
  fake.online = false
  await sync([sample()])
  vi.advanceTimersByTime(10000)
  const newest = sample()
  await sync([newest])
  expect((await read())?.points).toHaveLength(2)
  fake.online = true
  await sync()
  expect(fake.submit).toHaveBeenCalledWith({
    fix: expect.objectContaining({
      vehicle_id: 'bus',
      recorded_at: new Date(newest.timestamp).toISOString(),
    }),
  })
  expect((await read())?.points).toHaveLength(0)
  vi.advanceTimersByTime(10000)
  fake.submit.mockReturnValue({ data: 'forbidden' })
  await sync([sample()])
  expect(fake.on).toBe(false)
  expect(await read()).toBeNull()
})
it('discards queued fixes and retries only closure after an offline end', async () => {
  const { begin, sync, end, read } = await import('./tracker')
  await begin('owner', 'trip')
  fake.online = false
  await sync([sample()])
  fake.end.mockReturnValueOnce({ error: true })
  await expect(end('owner', 'trip')).rejects.toThrow()
  expect(fake.on).toBe(false)
  expect((await read())?.points).toEqual([])
  fake.online = true
  await sync([sample()])
  expect(fake.end).toHaveBeenCalledTimes(2)
  expect(fake.submit).not.toHaveBeenCalled()
  expect(await read()).toBeNull()
})
it('stops on revoked permission before storing or sending another fix', async () => {
  const { begin, sync, read } = await import('./tracker')
  await begin('owner', 'trip')
  fake.granted = false
  await sync([sample()])
  expect(fake.on).toBe(false)
  expect(await read()).toBeNull()
  expect(fake.submit).not.toHaveBeenCalled()
})
it('ignores a stale response but stops when a newer duty list drops the trip', async () => {
  const { begin, reconcile, read } = await import('./tracker')
  await begin('owner', 'trip')
  await reconcile('owner', [], Date.now() - 1)
  expect(fake.on).toBe(true)
  await reconcile('owner', [], Date.now() + 1)
  expect(fake.on).toBe(false)
  expect(await read()).toBeNull()
})
it('sends the initial foreground position without waiting for movement', async () => {
  const { begin, firstFix } = await import('./tracker')
  await begin('owner', 'trip')
  await firstFix()
  expect(fake.submit).toHaveBeenCalledWith({
    fix: expect.objectContaining({ source: 'driver_phone', vehicle_id: 'bus' }),
  })
})
