'use client'
import { createBrowserClient } from '@supabase/ssr'
import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import type { Database } from '@winelkar/database'
import { authConfig } from '@/lib/settings'
import { getLocation, locationError } from '@/lib/location'
import { Button } from '@/components/ui/button'

type Duty = {
  assignment: string
  vehicle: string
  code: string
  line: string
  destination: string
  trip: string | null
  started: string | null
  eligible: boolean
}
function client() {
  if (!authConfig) throw Error('config')
  return createBrowserClient<Database>(authConfig.url, authConfig.key)
}
async function fix() {
  const point = await getLocation()
  if (!Number.isFinite(point.coords.accuracy) || point.coords.accuracy > 100) throw Error('gpsWeak')
  return point
}

export function DriverPanel({ duties }: { duties: Duty[] }) {
  const t = useTranslations()
  const router = useRouter()
  const [selection, select] = useState('')
  const [trip, setTrip] = useState(duties.find((d) => d.trip))
  const [sharing, share] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReturnType<typeof locationError>>()
  const [last, setLast] = useState('')
  const chosen = duties.find((d) => d.assignment === selection)
  useEffect(() => {
    if (!sharing || !trip?.trip) return
    const tripId = trip.trip
    const vehicle = trip.vehicle
    const started = Date.parse(trip.started ?? '')
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    async function send() {
      try {
        const { coords, timestamp } = await fix()
        if (stopped) return
        // Some browsers return the preflight fix again even with maximumAge zero.
        // Never re-stamp it or send a position collected before this trip.
        if (!Number.isFinite(started) || timestamp < started) {
          setError('gpsWeak')
          timer = setTimeout(send, 3000)
          return
        }
        const { data, error } = await client()
          .rpc('ingest_position', {
            fix: {
              vehicle_id: vehicle,
              trip_id: tripId,
              latitude: coords.latitude,
              longitude: coords.longitude,
              accuracy_m: coords.accuracy,
              heading: Number.isFinite(coords.heading) ? Math.max(0, coords.heading ?? 0) : 0,
              speed_kmh: Math.max(0, coords.speed ?? 0) * 3.6,
              recorded_at: new Date(timestamp).toISOString(),
              source: 'driver_phone',
            },
          })
          .abortSignal(AbortSignal.timeout(10000))
        if (stopped) return
        if (data === 'forbidden' || error?.code === '42501') {
          share(false)
          setError('failed')
          router.refresh()
          return
        }
        if (error || !['accepted', 'rate', 'replay'].includes(data ?? '')) throw Error('failed')
        if (data === 'accepted') {
          setLast(new Date(timestamp).toLocaleTimeString())
          setError(undefined)
        }
      } catch (e) {
        if (stopped) return
        const key = locationError(e)
        setError(key)
        if (key === 'gpsPermission' || key === 'gpsSecure') {
          share(false)
          return
        }
      }
      if (!stopped) timer = setTimeout(send, 10000)
    }
    void send()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [sharing, trip, router])
  async function start() {
    if (!chosen || busy) return
    setBusy(true)
    setError(undefined)
    try {
      await fix()
      const { data, error } = await client().rpc('start_trip', { assignment: chosen.assignment })
      if (error || !data) throw Error('failed')
      setTrip({ ...chosen, trip: data, started: new Date().toISOString() })
      share(true)
    } catch (e) {
      setError(locationError(e))
    } finally {
      setBusy(false)
    }
  }
  async function end() {
    if (!trip?.trip || busy) return
    setBusy(true)
    share(false)
    try {
      const { data, error } = await client().rpc('end_trip', { trip: trip.trip })
      if (error || !data) throw Error('failed')
      setTrip(undefined)
      setLast('')
      select('')
      setError(undefined)
      router.refresh()
    } catch {
      setError('failed')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="grid gap-5 rounded-2xl border bg-card p-5">
      <p className="text-sm">{t('driverHint')}</p>
      {trip ? (
        <>
          <h2 className="text-xl font-bold">
            {trip.code} · {trip.line} → {trip.destination}
          </h2>
          <p role="status">
            {sharing ? (last ? t('gpsSent') + ' · ' + last : t('locating')) : t('offline')}
          </p>
          {!sharing && trip.eligible && (
            <Button
              disabled={busy}
              onClick={() => {
                setError(undefined)
                share(true)
              }}
            >
              {t('resumeGps')}
            </Button>
          )}
          <Button variant="destructive" disabled={busy} onClick={end}>
            {t('finishTrip')}
          </Button>
        </>
      ) : duties.length ? (
        <>
          <label>
            {t('pickBus')}
            <select
              className="mt-2 block min-h-12 w-full rounded-xl border bg-background px-2"
              disabled={busy}
              value={selection}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">—</option>
              {duties.map((d) => (
                <option key={d.assignment} value={d.assignment}>
                  {d.code} · {d.line} → {d.destination}
                </option>
              ))}
            </select>
          </label>
          <Button disabled={busy || !chosen?.eligible} onClick={start}>
            {busy ? t('locating') : t('beginTrip')}
          </Button>
        </>
      ) : (
        <p>{t('noBus')}</p>
      )}
      {error && <p role="alert">{t(error)}</p>}
    </section>
  )
}
