'use client'
import { getLocation, locationError } from '@/lib/location'
import { useOnline } from '@/components/connectivity'
import { useTimetable } from './offline'
import { useTracking } from './use-tracking'
import { freshness, symbols } from './tracking'
import { arrival } from './journey'
import { favorite } from './passenger-actions'
import { Planner, Feedback } from './passenger-tools'
import dynamic from 'next/dynamic'
import './transit.css'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { Language } from '@winelkar/validation'
import {
  BusFront,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  MapPin,
  UserRound,
  ArrowUpRight,
  Search,
  Star,
  X,
  Clock3,
  Route,
  LocateFixed,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { distance, nextStop, search, type Line, type Network, type Point } from './network'
import { motion, useReducedMotion } from 'motion/react'

const MapView = dynamic(() => import('./map-view'), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
})
type Filter = 'all' | 'lines' | 'stops' | 'favorites'
type Props = {
  initial: Network
  brand: ReactNode
  language: ReactNode
  failure?: boolean
  savedIds?: string[]
}
export function Explorer({ initial, brand, language, failure, savedIds }: Props) {
  const online = useOnline()
  const snapshot = useTracking(initial)
  const network = useMemo(
    () => (online ? snapshot : { ...snapshot, fixes: [] }),
    [online, snapshot],
  )
  const [now, setNow] = useState(0)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, 1000)
    tick()
    return () => clearInterval(id)
  }, [])
  function status(f: Network['fixes'][number]) {
    if (!now && !f.simulated) return '…'
    const state = freshness(f, now)
    return symbols[state] + ' ' + t(state)
  }
  const locale = useLocale() as Language
  const t = useTranslations()
  const [value, setValue] = useState('')
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<Filter>('all')
  const [selected, setSelected] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [focus, setFocus] = useState<Point>()
  const [location, setLocation] = useState<{ point: Point; accuracy: number }>()
  const [gps, setGps] = useState<ReturnType<typeof locationError> | 'locating' | ''>('')
  const [favorites, setFavorites] = useState<string[]>(savedIds ?? [])
  useTimetable(initial, locale, favorites)
  const [planning, plan] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  useEffect(() => {
    if (!initial.demo) return
    try {
      const stored = JSON.parse(localStorage.getItem('demo-favorites') ?? '[]')
      if (Array.isArray(stored))
        queueMicrotask(() => setFavorites(stored.filter((id) => typeof id === 'string')))
    } catch {}
  }, [initial.demo])
  const reduced = useReducedMotion()
  useEffect(() => {
    const timer = setTimeout(() => setQuery(value), 180)
    return () => clearTimeout(timer)
  }, [value])
  const choose = useCallback(
    (id: string) => {
      plan(false)
      setSelected(id)
      setExpanded(false)
      const point =
        network.stops.find((s) => s.id === id)?.point ??
        network.fixes.find((f) => f.id === id)?.point ??
        network.lines.find((l) => l.id === id)?.path[0]
      if (point) setFocus([...point])
    },
    [network],
  )
  async function locate() {
    if (gps === 'locating') return
    setGps('locating')
    try {
      const { coords } = await getLocation()
      const point: Point = [coords.longitude, coords.latitude]
      setLocation({ point, accuracy: coords.accuracy })
      setFocus(point)
      setGps('')
    } catch (error) {
      setLocation(undefined)
      setGps(locationError(error))
    }
  }
  const results = useMemo(
    () => search({ ...initial, buses: network.buses }, query),
    [initial, network.buses, query],
  )
  const info = network.buses?.find((b) => b.id === selected)
  const bus = network.fixes.find((f) => f.id === selected)
  const line = network.lines.find((l) => l.id === (bus?.route ?? info?.route ?? selected))
  const station = network.stops.find((s) => s.id === selected)
  const serving = station ? network.lines.filter((l) => l.stops.includes(station.id)) : []
  const nearest =
    bus && line && !['stale', 'offline'].includes(freshness(bus, now))
      ? nextStop(line, bus.point, network.stops)
      : undefined
  const sorted = useMemo(
    () =>
      location
        ? [...results.stations].sort(
            (a, b) => distance(location.point, a.point) - distance(location.point, b.point),
          )
        : results.stations,
    [results.stations, location],
  )
  const activeLines =
    tab === 'stops'
      ? []
      : tab === 'favorites'
        ? results.lines.filter((l) => favorites.includes(l.id))
        : results.lines
  const activeStops =
    tab === 'lines'
      ? []
      : tab === 'favorites'
        ? sorted.filter((s) => favorites.includes(s.id))
        : sorted
  function end(l: Line) {
    return network.stops.find((s) => s.id === l.stops.at(-1))?.names[locale] ?? l.destination
  }
  const visible = useMemo(() => {
    if (!query && tab === 'all') return network
    const lines = results.lines.filter((l) => tab !== 'favorites' || favorites.includes(l.id))
    return {
      ...network,
      lines,
      fixes:
        tab === 'stops' ? [] : network.fixes.filter((f) => lines.some((l) => l.id === f.route)),
      stops: network.stops.filter((s) =>
        tab === 'favorites'
          ? favorites.includes(s.id)
          : results.stations.includes(s) || lines.some((l) => l.stops.includes(s.id)),
      ),
    }
  }, [network, query, results, tab, favorites])
  function row(l: Line) {
    return (
      <button type="button" key={l.id} onClick={() => choose(l.id)} className="result-row">
        <span className="line-number" dir="ltr">
          {l.number}
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block">{l.names[locale]}</strong>
          <span className="text-sm text-muted-foreground">{end(l)}</span>
        </span>
        <ChevronRight className="rtl:rotate-180" size={17} />
      </button>
    )
  }
  const shownBuses = network.fixes.filter((f) =>
    line ? line.id === f.route : station ? serving.some((l) => l.id === f.route) : true,
  )
  const favoriteId = line?.id ?? station?.id
  const saved = favoriteId && favorites.includes(favoriteId)
  function eta(f: Network['fixes'][number], target: typeof nearest) {
    const l = network.lines.find((l) => l.id === f.route)
    const range = target && l && now ? arrival(f, l, target, network.stops, now) : null
    return range ? t('estimate', { range: range.join('–') }) : t('unavailable')
  }
  return (
    <main className="transit-app">
      <h1 className="sr-only">{t('title')}</h1>
      <header className="transit-header">
        <div className="flex items-center justify-between gap-2">
          {brand}
          <Link
            className="grid size-11 place-items-center rounded-full bg-muted"
            aria-label={t('profile')}
            href="/account"
          >
            <UserRound size={20} />
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1">
          {language}
          {network.demo && (
            <strong role="status" className="text-xs text-primary">
              {t('simulation')}
            </strong>
          )}
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-4 top-3.5 text-muted-foreground"
            size={20}
          />
          <Input
            type="search"
            aria-label={t('find')}
            placeholder={t('find')}
            value={value}
            onChange={(e) => {
              plan(false)
              setValue(e.target.value)
              setSelected('')
              setExpanded(Boolean(e.target.value))
            }}
            className="min-h-12 rounded-2xl bg-background ps-11 pe-3"
          />
        </div>
      </header>
      <div className="transit-map">
        <MapView
          network={visible}
          selected={selected}
          choose={choose}
          location={location}
          locate={locate}
          focus={focus}
        />
      </div>
      <section
        className={expanded ? 'transit-results expanded' : 'transit-results'}
        aria-label={t('nearby')}
      >
        <div className="sticky top-0 z-10 bg-card pb-2">
          <div className="flex items-center justify-between gap-1">
            <h2 className="text-lg font-bold">
              {planning ? t('plan') : selected ? t('selected') : query ? t('find') : t('nearby')}
            </h2>
            <div className="flex">
              <Button variant="ghost" aria-label={t('locate')} className="size-11" onClick={locate}>
                <LocateFixed />
              </Button>
              {!selected && (
                <Button
                  variant="outline"
                  className="min-h-11"
                  aria-pressed={planning}
                  onClick={() => {
                    plan(!planning)
                    setExpanded(true)
                  }}
                >
                  {planning ? t('close') : t('plan')}
                </Button>
              )}
              {selected && (
                <Button
                  variant="ghost"
                  className="size-11"
                  aria-label={t('close')}
                  onClick={() => setSelected('')}
                >
                  <X />
                </Button>
              )}
              <Button
                variant="ghost"
                className="size-11 md:hidden"
                aria-label={t(expanded ? 'collapse' : 'expand')}
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? <ChevronDown /> : <ChevronUp />}
              </Button>
            </div>
          </div>
          {gps && (
            <p role="status" className="text-sm">
              {t(gps)}
              {gps !== 'locating' && (
                <Button variant="outline" onClick={locate}>
                  {t('retry')}
                </Button>
              )}
            </p>
          )}
          {failure && <p role="alert">{t('networkError')}</p>}
          {saveError && <p role="alert">{t('failed')}</p>}
          {!selected && !planning && (
            <div className="flex flex-wrap gap-1">
              {(['all', 'lines', 'stops', 'favorites'] as const).map((filter) => (
                <Button
                  key={filter}
                  className="min-h-11"
                  aria-label={t(filter)}
                  variant={tab === filter ? 'default' : 'ghost'}
                  aria-pressed={tab === filter}
                  onClick={() => {
                    setTab(filter)
                    setExpanded(true)
                  }}
                >
                  {filter === 'favorites' ? <Star /> : t(filter)}
                </Button>
              ))}
            </div>
          )}
        </div>
        {planning ? (
          <Planner network={network} location={location?.point} choose={choose} locate={locate} />
        ) : line || station ? (
          <motion.article
            key={selected}
            initial={reduced ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-3 py-2"
          >
            <div className="flex items-center gap-3">
              {line ? (
                <span dir="ltr" className="line-number">
                  {line.number}
                </span>
              ) : (
                <MapPin />
              )}
              <h3 className="flex-1 text-xl font-bold">{(line ?? station)?.names[locale]}</h3>
              {favoriteId && (
                <Button
                  aria-pressed={!!saved}
                  variant="outline"
                  className="size-11"
                  aria-label={t(saved ? 'unfavorite' : 'favorite')}
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true)
                    setSaveError(false)
                    const next = saved
                      ? favorites.filter((id) => id !== favoriteId)
                      : [...favorites, favoriteId]
                    try {
                      if (network.demo) localStorage.setItem('demo-favorites', JSON.stringify(next))
                      else if (!(await favorite(favoriteId, Boolean(station), !saved)))
                        throw Error('favorite')
                      setFavorites(next)
                    } catch {
                      setSaveError(true)
                    } finally {
                      setSaving(false)
                    }
                  }}
                >
                  <Star fill={saved ? 'currentColor' : 'none'} />
                </Button>
              )}
            </div>
            {info && (
              <section className="grid gap-1 rounded-xl bg-muted p-3">
                <strong>{info.name}</strong>
                {info.returned && info.elapsed !== null ? (
                  <>
                    <p>
                      {t('returnedAt')} ·{' '}
                      {new Date(info.returned).toLocaleString(locale, { timeZone: 'Africa/Tunis' })}
                    </p>
                    <p>
                      {t('roundTime')} ·{' '}
                      <bdi>
                        {[
                          Math.floor(info.elapsed / 3600),
                          Math.floor(info.elapsed / 60) % 60,
                          info.elapsed % 60,
                        ]
                          .map((n) => String(n).padStart(2, '0'))
                          .join(':')}
                      </bdi>
                    </p>
                  </>
                ) : (
                  <p>{t('noReturn')}</p>
                )}
                {!bus && <p>{t('offline')}</p>}
              </section>
            )}
            {line && (
              <>
                <p>
                  <ArrowUpRight className="inline" size={18} /> {t('destination')} · {end(line)}
                </p>
                <p>
                  {t('direction')} · {line.direction}
                </p>
              </>
            )}
            {nearest && (
              <p>
                {t('nextStop')} · {nearest.names[locale]}
              </p>
            )}
            {bus && <p>{status(bus)}</p>}
            {bus?.recorded && (
              <p>
                {t('updated')} · {new Date(bus.recorded).toLocaleTimeString(locale)}
              </p>
            )}
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock3 size={17} />
              {bus ? eta(bus, nearest) : station ? t('approaching') : t('unavailable')}
            </p>
            {shownBuses.map((f) => (
              <button className="result-row" key={f.id} onClick={() => choose(f.id)}>
                <BusFront size={19} />
                {network.buses?.find((b) => b.id === f.id)?.name}{' '}
                {network.lines.find((l) => l.id === f.route)?.number} · {status(f)}
                {station && <span>{eta(f, station)}</span>}
              </button>
            ))}
            {serving.map(row)}
            {line &&
              line.stops.map((id, i) => (
                <button key={i} className="result-row" onClick={() => choose(id)}>
                  <MapPin size={18} />
                  {network.stops.find((s) => s.id === id)?.names[locale]}
                </button>
              ))}
          </motion.article>
        ) : (
          <>
            {tab === 'all' &&
              results.buses.map((b) => {
                const fix = network.fixes.find((f) => f.id === b.id)
                return (
                  <button
                    key={b.id}
                    className="result-row"
                    type="button"
                    onClick={() => choose(b.id)}
                  >
                    <BusFront />
                    <strong>{b.name}</strong>
                    {network.lines.find((l) => l.id === b.route)?.number} ·{' '}
                    {fix ? status(fix) : t('offline')}
                  </button>
                )
              })}
            {!query &&
              tab === 'all' &&
              network.fixes.map((f) => (
                <button
                  type="button"
                  key={f.id}
                  className="result-row"
                  onClick={() => choose(f.id)}
                >
                  <BusFront className="text-primary" />
                  <strong>
                    {network.buses?.find((b) => b.id === f.id)?.name}{' '}
                    {network.lines.find((l) => l.id === f.route)?.number}
                  </strong>
                  <span className="text-sm">{status(f)}</span>
                </button>
              ))}
            {activeLines.map(row)}
            {activeStops.map((s) => (
              <button key={s.id} type="button" onClick={() => choose(s.id)} className="result-row">
                <MapPin size={18} />
                <span className="flex-1">{s.names[locale]}</span>
                {location && (
                  <small>
                    {distance(location.point, s.point)} {t('meters')}
                  </small>
                )}
              </button>
            ))}
            {!activeLines.length &&
              !activeStops.length &&
              !(tab === 'all' && results.buses.length) && (
                <div
                  role="status"
                  className="grid justify-items-center gap-3 p-5 text-center text-muted-foreground"
                >
                  <Route />
                  {t(tab === 'favorites' ? 'noneSaved' : query ? 'noResults' : 'noService')}
                </div>
              )}
          </>
        )}
        {!network.demo && <Feedback />}
      </section>
    </main>
  )
}
