import { useMemo, useState, useTransition } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { Language } from '@winelkar/validation'
import { Button } from '@/components/ui/button'
import { distance, type Network, type Point } from './network'
import { duration, journeys } from './journey'
import { report } from './passenger-actions'

export function Planner({
  network,
  location,
  choose,
  locate,
}: {
  network: Network
  location?: Point
  choose: (id: string) => void
  locate: () => void
}) {
  const t = useTranslations(),
    locale = useLocale() as Language
  const [start, setStart] = useState(''),
    [end, setEnd] = useState('')
  const nearest = useMemo(
    () =>
      location
        ? [...network.stops].sort(
            (a, b) => distance(a.point, location) - distance(b.point, location),
          )[0]
        : undefined,
    [network.stops, location],
  )
  const from = start === 'near' ? (nearest?.id ?? '') : start
  const walk = start === 'near' && nearest && location ? distance(nearest.point, location) : 0
  const paths = useMemo(() => journeys(network.lines, from, end), [network.lines, from, end])
  const name = (id: string) => network.stops.find((s) => s.id === id)?.names[locale]
  function field(origin: boolean) {
    const label = t(origin ? 'boarding' : 'destination')
    return (
      <label>
        {label}
        <select
          className="block min-h-12 w-full rounded-xl border bg-background px-2"
          value={origin ? start : end}
          onChange={(e) => {
            if (origin) {
              setStart(e.target.value)
              if (e.target.value === 'near' && !location) locate()
            } else setEnd(e.target.value)
          }}
        >
          <option value="">—</option>
          {origin && <option value="near">{t('you')}</option>}
          {network.stops.map((s) => (
            <option value={s.id} key={s.id}>
              {s.names[locale]}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <div className="grid gap-3 py-3">
      {!network.stops.length && <p role="status">{t('noStops')}</p>}
      {field(true)}
      {field(false)}
      {start === 'near' && nearest && (
        <p>
          {t('walk')} · {walk} {t('meters')} · {name(from)}
        </p>
      )}
      <div aria-live="polite">
        {from && end && !paths.length && <p>{t('noPath')}</p>}
        {paths.map((legs, i) => {
          const total = duration(legs, network.stops, walk)
          return (
            <article className="mb-3 rounded-2xl border p-3" key={i}>
              {legs.map((leg, index) => (
                <button className="result-row" key={index} onClick={() => choose(leg.line.id)}>
                  <span className="line-number">{leg.line.number}</span>
                  <span>
                    {index > 0 && <strong>{t('transfer')} · </strong>}
                    {name(leg.from)} → {name(leg.to)}
                    <small className="block">
                      {leg.line.direction} · {leg.line.destination}
                    </small>
                  </span>
                </button>
              ))}
              <p className="pt-2 text-sm">
                {total ? t('journeyEstimate', { minutes: total }) : t('unavailable')}
              </p>
            </article>
          )
        })}
      </div>
    </div>
  )
}
export function Feedback() {
  const t = useTranslations()
  const [busy, start] = useTransition()
  const [message, set] = useState('')
  return (
    <details className="my-4">
      <summary className="cursor-pointer py-3 font-semibold text-primary">{t('report')}</summary>
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const form = e.currentTarget
          const body = String(new FormData(form).get('body'))
          start(async () => {
            try {
              if (await report(body)) {
                form.reset()
                set(t('sentReport'))
                return
              }
            } catch {}
            set(t('failed'))
          })
        }}
      >
        <label>
          {t('reportHint')}
          <textarea
            name="body"
            className="block w-full rounded-xl border p-3"
            required
            minLength={3}
            maxLength={1000}
          />
        </label>
        <Button disabled={busy} type="submit">
          {t('sendReport')}
        </Button>
        <p role="status">{message}</p>
      </form>
    </details>
  )
}
