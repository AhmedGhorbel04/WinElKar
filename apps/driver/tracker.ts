import * as Location from 'expo-location'
import * as Tasks from 'expo-task-manager'
import * as Secure from 'expo-secure-store'
import * as Network from 'expo-network'
import { createClient, processLock } from '@supabase/supabase-js'
import type { Database } from '@winelkar/database'
import { authorized, enqueue, interval, pending, type Point } from './queue'

const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const storage = {
  getItem: (id: string) => Secure.getItemAsync(id),
  setItem: (id: string, value: string) =>
    Secure.setItemAsync(id, value, {
      keychainAccessible: Secure.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    }),
  removeItem: (id: string) => Secure.deleteItemAsync(id),
}
export const db =
  url?.startsWith('https://') && key?.startsWith('sb_publishable_')
    ? createClient<Database>(url, key, {
        auth: {
          storage,
          lock: processLock,
          detectSessionInUrl: false,
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null

export type Duty = {
  assignment: string
  vehicle: string
  code: string
  line: string
  destination: string
  trip: string | null
  started: string | null
  until: string | null
  eligible: boolean
}
// AbortSignal.timeout isn't available in every Hermes runtime.
export function deadline() {
  const controller = new AbortController()
  setTimeout(() => controller.abort(), 10000)
  return controller.signal
}
export async function duties() {
  const { data, error } = await db!.rpc('driver_duties').abortSignal(deadline())
  if (error || !Array.isArray(data)) throw Error('duties')
  return data as Duty[]
}
type State = {
  owner: string
  trip: string
  vehicle: string
  started: number
  expires: number
  contact: number
  last: number
  points: Point[]
  ending: boolean
  issue: boolean
}
const task = 'winelkar-active-trip'
export async function read(): Promise<State | null> {
  const raw = await storage.getItem(task)
  return raw ? JSON.parse(raw) : null
}
const save = (state: State) => storage.setItem(task, JSON.stringify(state))
let work = Promise.resolve()
function serial(fn: () => Promise<void>) {
  const result = work.then(fn)
  work = result.catch(() => {})
  return result
}
async function stop() {
  if (await Location.hasStartedLocationUpdatesAsync(task))
    await Location.stopLocationUpdatesAsync(task)
}
let stopping = false
async function discard() {
  try {
    await stop()
  } finally {
    await storage.removeItem(task)
  }
}
// A discarded or revoked session must not keep collecting headless fixes.
db?.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') {
    stopping = true
    void serial(discard).catch(() => stop())
  }
})
export function reconcile(owner: string, rows: Duty[], checkedAt: number) {
  return serial(async () => {
    const current = await read()
    if (!current || current.ending || current.contact >= checkedAt) return
    if (current.owner !== owner || !rows.some((row) => row.trip === current.trip && row.eligible))
      await discard()
  })
}
export async function permissions() {
  if (!(await Location.hasServicesEnabledAsync())) return false
  if (!(await Location.requestForegroundPermissionsAsync()).granted) return false
  return (await Location.requestBackgroundPermissionsAsync()).granted
}
// Request a foreground fix immediately, even while the vehicle is parked.
export async function firstFix() {
  try {
    const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
    await sync([fix])
  } catch {
    // The background task remains active and will deliver the next available fix.
  }
}
export function begin(owner: string, trip: string) {
  return serial(async () => {
    const duty = (await duties()).find((d) => d.trip === trip && d.eligible)
    if (!duty?.started || !db || (await db.auth.getSession()).data.session?.user.id !== owner)
      throw Error('trip')
    stopping = false
    const state: State = {
      owner,
      trip,
      vehicle: duty.vehicle,
      started: Date.parse(duty.started),
      expires: duty.until ? Date.parse(duty.until) : Number.MAX_SAFE_INTEGER,
      contact: Date.now(),
      last: 0,
      points: [],
      ending: false,
      issue: false,
    }
    await save(state)
    try {
      await Location.startLocationUpdatesAsync(task, {
        accuracy: Location.Accuracy.High,
        timeInterval: 10000,
        distanceInterval: 0,
        activityType: Location.ActivityType.AutomotiveNavigation,
        showsBackgroundLocationIndicator: true,
        pausesUpdatesAutomatically: false,
        foregroundService: {
          notificationTitle: 'WinElKar',
          notificationBody: 'Trip active · GPS sharing',
          killServiceOnDestroy: true,
        },
      })
    } catch (error) {
      await storage.removeItem(task)
      throw error
    }
  })
}
async function finish(state: State) {
  state.points = []
  state.ending = true
  try {
    await save(state)
  } finally {
    await stop()
  }
  if (!db) throw Error('configuration')
  const { error } = await db.rpc('end_trip', { trip: state.trip }).abortSignal(deadline())
  if (error) throw Error('end')
  await storage.removeItem(task)
}
export function end(owner: string, trip: string) {
  stopping = true
  return serial(async () => {
    const state = await read()
    if (state?.trip === trip && state.owner === owner) return finish(state)
    await stop()
    const { error } = await db!.rpc('end_trip', { trip }).abortSignal(deadline())
    if (error) throw Error('end')
  })
}
export function sync(locations: Location.LocationObject[] = []) {
  return serial(async () => {
    const state = await read()
    if (!state || !db) {
      await stop()
      return
    }
    if (state.ending) return finish(state)
    if (stopping) return
    const now = Date.now()
    if (
      !authorized(state.expires, state.contact, now) ||
      !(await Location.getBackgroundPermissionsAsync()).granted
    ) {
      await discard()
      return
    }
    state.points = pending(state.points, now)
    for (const loc of locations) {
      if (loc.timestamp <= state.last) continue
      const next = enqueue(state.points, loc, state.started, now)
      state.issue = next === state.points
      state.points = next
    }
    await save(state)
    const point = state.points.at(-1)
    if (!point || point.at - state.last < interval(point.speed)) return
    if (!(await Network.getNetworkStateAsync()).isConnected) return
    const {
      data: { session },
    } = await db.auth.getSession()
    if (!session || session.user.id !== state.owner) {
      await discard()
      return
    }
    if (stopping || !authorized(state.expires, state.contact, Date.now())) return
    const { data, error } = await db
      .rpc('ingest_position', {
        fix: {
          vehicle_id: state.vehicle,
          trip_id: state.trip,
          latitude: point.lat,
          longitude: point.lon,
          accuracy_m: point.accuracy,
          heading: point.heading,
          speed_kmh: point.speed,
          recorded_at: new Date(point.at).toISOString(),
          source: 'driver_phone',
        },
      })
      .abortSignal(deadline())
    if (error?.code === '42501' || error?.code === 'PGRST301') {
      await discard()
      return
    }
    if (error) {
      state.issue = true
      await save(state)
      return
    }
    if (data === 'rate') return
    if (data === 'forbidden') {
      await discard()
      return
    }
    state.points = []
    state.issue = data !== 'accepted' && data !== 'replay'
    if (!state.issue) {
      state.last = point.at
      state.contact = Date.now()
    }
    await save(state)
  })
}
Tasks.defineTask<{ locations: Location.LocationObject[] }>(task, async ({ data, error }) => {
  if (error) {
    await stop()
    return
  }
  try {
    await sync(data.locations)
  } catch {
    await stop()
  }
})
export async function running() {
  return Location.hasStartedLocationUpdatesAsync(task)
}
