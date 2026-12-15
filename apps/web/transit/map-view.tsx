'use client'

import { Map as LibreMap, Marker, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef, useState } from 'react'
import { useTranslations, useLocale } from 'next-intl'
import type { Language } from '@winelkar/validation'
import { Plus, Minus, LocateFixed } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { freshness, symbols } from './tracking'
import { accuracyRing, sfax, type Network, type Point } from './network'

setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString())
const tiles = process.env.NEXT_PUBLIC_TILE_URL
const attribution = process.env.NEXT_PUBLIC_TILE_ATTRIBUTION
const configured = Boolean(tiles && attribution)
type Props = {
  network: Network
  selected: string
  choose: (id: string) => void
  location?: { point: Point; accuracy: number }
  locate: () => void
  focus?: Point
}

export default function MapView({ network, selected, choose, location, locate, focus }: Props) {
  const lastPoints = useRef(new Map<string, Point>())
  const host = useRef<HTMLDivElement>(null)
  const instance = useRef<LibreMap | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [tileError, setTileError] = useState(false)
  const t = useTranslations()
  const locale = useLocale() as Language
  useEffect(() => {
    if (!host.current) return
    let map: LibreMap
    try {
      map = new LibreMap({
        container: host.current,
        center: sfax,
        zoom: 12.8,
        pixelRatio: Math.min(window.devicePixelRatio, 1.5),
        maxZoom: 18,
        attributionControl: false,
        style: {
          version: 8,
          sources: configured
            ? { streets: { type: 'raster', tiles: [tiles!], tileSize: 256, maxzoom: 19 } }
            : {},
          layers: [
            { id: 'base', type: 'background', paint: { 'background-color': '#dfebe6' } },
            ...(configured
              ? [
                  {
                    id: 'streets',
                    type: 'raster' as const,
                    source: 'streets',
                    paint: { 'raster-saturation': -0.48, 'raster-opacity': 0.85 },
                  },
                ]
              : []),
          ],
        },
      })
    } catch {
      queueMicrotask(() => setFailed(true))
      return
    }
    instance.current = map
    map.on('error', () => setTileError(true))
    map.once('load', () => {
      if (instance.current !== map) return
      map.addSource('lines', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({
        id: 'halo',
        type: 'line',
        source: 'lines',
        paint: { 'line-width': 9, 'line-color': '#ffffff', 'line-opacity': 0.86 },
      })
      map.addLayer({
        id: 'route',
        type: 'line',
        source: 'lines',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'width'],
          'line-opacity': ['get', 'opacity'],
        },
      })
      map.addSource('accuracy', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: 'area',
        type: 'fill',
        source: 'accuracy',
        paint: { 'fill-color': '#246ad4', 'fill-opacity': 0.16 },
      })
      setReady(true)
    })
    const resize = new ResizeObserver(() => map.resize())
    resize.observe(host.current)
    return () => {
      resize.disconnect()
      instance.current = null
      map.remove()
    }
  }, [])
  const active =
    network.fixes.find((f) => f.id === selected)?.route ??
    network.lines.find((l) => l.id === selected)?.id
  const select = useRef(choose)
  useEffect(() => {
    select.current = choose
  }, [choose])
  useEffect(() => {
    const map = instance.current
    if (!ready || !map) return
    const routes = map.getSource<GeoJSONSource>('lines')
    void routes
      ?.setData({
        type: 'FeatureCollection',
        features: network.lines
          .filter((l) => l.path.length > 1)
          .map((line, i) => ({
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: line.path },
            properties: {
              width: line.id === active ? 7 : 4,
              opacity: active && active !== line.id ? 0.35 : 1,
              color: i % 2 ? '#6245b5' : '#047857',
            },
          })),
      })
      .catch(() => setTileError(true))
  }, [network.lines, ready, active])
  useEffect(() => {
    const map = instance.current
    if (!ready || !map) return
    const pins = network.stops.map((stop) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'station-pin'
      button.title = stop.names[locale]
      button.setAttribute('aria-label', button.title)
      button.setAttribute('aria-pressed', String(stop.id === selected))
      button.append(document.createElement('span'))
      button.onclick = () => select.current(stop.id)
      return new Marker({ element: button }).setLngLat(stop.point).addTo(map)
    })
    return () => pins.forEach((pin) => pin.remove())
  }, [network.stops, ready, locale, selected])
  useEffect(() => {
    const map = instance.current
    if (!ready || !map) return
    const markers: Marker[] = []
    const transitions: Array<{ marker: Marker; from: Point; to: Point }> = []
    const nextPoints = new Map<string, Point>()
    const badges: Array<() => void> = []

    function marker(
      point: Point,
      id: string,
      label: string,
      number?: string,
      heading?: number | null,
      fix?: Network['fixes'][number],
    ) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = number ? 'vehicle-pin' : 'station-pin'
      button.setAttribute('aria-label', label)
      button.setAttribute('aria-pressed', String(selected === id))
      button.title = label
      const body = document.createElement('span')
      if (number) {
        const text = document.createTextNode(number)
        body.append(text)
        if (fix) {
          const update = () => {
            const state = freshness(fix, Date.now())
            if (button.dataset.state === state) return
            button.dataset.vehicle = fix.id
            button.dataset.state = state
            button.title = t(state) + ' · ' + label
            button.setAttribute('aria-label', button.title)
            text.data = symbols[state] + ' ' + number
          }
          update()
          badges.push(update)
        }
        if (heading != null) {
          const arrow = document.createElement('i')
          arrow.setAttribute('aria-hidden', 'true')
          arrow.style.transform = 'rotate(' + heading + 'deg)'
          body.append(arrow)
        }
      }
      button.append(body)
      button.onclick = () => choose(id)
      const from = lastPoints.current.get(id)
      const animate =
        number &&
        from &&
        (from[0] !== point[0] || from[1] !== point[1]) &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      const pin = new Marker({ element: button }).setLngLat(animate ? from : point).addTo(map!)
      if (number) nextPoints.set(id, point)
      if (animate) transitions.push({ marker: pin, from, to: point })
      markers.push(pin)
    }
    for (const f of network.fixes) {
      const line = network.lines.find((l) => l.id === f.route)
      if (line)
        marker(f.point, f.id, [line.number, line.names[locale]].join(' '), line.number, f.heading, {
          ...f,
        })
    }
    lastPoints.current = nextPoints
    const timer = setInterval(() => badges.forEach((update) => update()), 1000)
    const start = performance.now()
    let frame = 0
    function move(time: number) {
      const fraction = Math.min(1, Math.max(0, (time - start) / 750))
      for (const { marker, from, to } of transitions) {
        marker.setLngLat([
          from[0] + fraction * (to[0] - from[0]),
          from[1] + fraction * (to[1] - from[1]),
        ])
      }
      if (fraction < 1) frame = requestAnimationFrame(move)
    }
    if (transitions.length) frame = requestAnimationFrame(move)
    return () => {
      clearInterval(timer)
      cancelAnimationFrame(frame)
      markers.forEach((m) => m.remove())
    }
  }, [network, selected, ready, choose, locale, t])
  useEffect(() => {
    const map = instance.current
    if (!ready || !map || !location) return
    const dot = document.createElement('div')
    dot.className = 'location-dot'
    dot.setAttribute('role', 'img')
    dot.setAttribute('aria-label', t('you'))
    const marker = new Marker({ element: dot }).setLngLat(location.point).addTo(map)
    void map
      .getSource<GeoJSONSource>('accuracy')
      ?.setData({ type: 'Polygon', coordinates: [accuracyRing(location.point, location.accuracy)] })
      .catch(() => setTileError(true))
    return () => {
      marker.remove()
    }
  }, [ready, location, t])
  useEffect(() => {
    if (focus && ready)
      instance.current?.easeTo({
        center: focus,
        zoom: 15,
        duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 420,
      })
  }, [focus, ready])
  return (
    <section className="relative isolate size-full overflow-hidden" aria-label={t('map')}>
      <div ref={host} className="size-full" />
      {failed ? (
        <p className="absolute inset-x-4 top-6 rounded-xl bg-card p-4 text-center" role="alert">
          {t('tileError')}
        </p>
      ) : (
        <>
          {(!configured || tileError) && (
            <p
              role="status"
              className="absolute left-3 top-3 max-w-[65%] rounded-lg bg-card px-3 py-2 text-xs"
            >
              {t('tiles')}
            </p>
          )}
          <div className="absolute right-3 top-3 grid gap-2">
            <Button
              aria-label={t('zoomIn')}
              variant="outline"
              className="size-12 shadow-sm"
              onClick={() => instance.current?.zoomIn()}
            >
              <Plus />
            </Button>
            <Button
              aria-label={t('zoomOut')}
              variant="outline"
              className="size-12 shadow-sm"
              onClick={() => instance.current?.zoomOut()}
            >
              <Minus />
            </Button>
            <Button aria-label={t('locate')} className="size-12 shadow-sm" onClick={locate}>
              <LocateFixed />
            </Button>
          </div>
        </>
      )}
      {configured && (
        <div className="absolute bottom-0 end-0 bg-card px-2 py-1 text-[11px]" dir="ltr">
          ©{' '}
          <a className="underline" href="https://www.openstreetmap.org/copyright">
            OpenStreetMap
          </a>{' '}
          · {attribution}
        </div>
      )}
    </section>
  )
}
