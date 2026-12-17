import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { word, type Word } from './words'
import type { Row, Rows, Section } from './dashboard'

export function Editor({
  section: s,
  rows,
  row: r,
  locale,
  submit,
  busy,
  close,
}: {
  section: Section
  rows: Rows
  row: Row
  locale: string
  submit: (f: FormData) => void
  busy: boolean
  close: () => void
}) {
  const w = (k: Word) => word(locale, k),
    t = useTranslations()
  const [order, setOrder] = useState<string[]>((r.stops as string[]) ?? ['', ''])
  const style = 'mt-1 block min-h-12 w-full rounded-xl border bg-background p-2'
  const val = (k: string) => String(r[k] ?? '')
  const name = (o: Row) =>
    String(
      o['name_' + locale] ?? o.name ?? o.code ?? rows.user.find((u) => u.id === o.id)?.display_name,
    )
  function field(k: string, label: string, numeric = false) {
    return (
      <label key={k}>
        {label}
        <input
          className={style}
          name={k}
          type={numeric ? 'number' : 'text'}
          step={numeric ? 'any' : undefined}
          defaultValue={val(k)}
          required
          maxLength={120}
        />
      </label>
    )
  }
  function select(key: string, resource: Section, list = rows[resource]) {
    return (
      <label>
        {w(resource)}
        <select className={style} required name={key} defaultValue={val(key)}>
          <option value="">—</option>
          {list
            .filter((o) => !r.id || o.id === r[key])
            .map((o) => (
              <option value={String(o.id)} key={String(o.id)}>
                {resource === 'route' ? o.number + ' · ' + o.direction + ' · ' : ''}
                {name(o)} · {String(o.id).slice(0, 6)}
              </option>
            ))}
        </select>
      </label>
    )
  }
  return (
    <form className="grid gap-4 rounded-2xl border bg-card p-5 md:grid-cols-2" action={submit}>
      <h2 className="text-xl font-bold md:col-span-2">{w(s)}</h2>
      <input type="hidden" name="kind" value={s} />
      {!!r.id && <input type="hidden" name="id" value={val('id')} />}
      {s === 'operator' && field('name', w('name'))}
      {['city', 'route', 'stop'].includes(s) &&
        ['ar', 'fr', 'en'].map((l) => field('name_' + l, w('name') + ' · ' + l.toUpperCase()))}
      {(s === 'route' || s === 'stop') && select('city_id', 'city')}
      {(s === 'city' || s === 'stop') && (
        <>
          {field('latitude', w('latitude'), true)}
          {field('longitude', w('longitude'), true)}
        </>
      )}
      {s === 'stop' && (
        <label>
          {w('accessible')}
          <select name="accessible" className={style} defaultValue={val('accessible')}>
            <option value="">{w('unknown')}</option>
            <option value="true">{w('yes')}</option>
            <option value="false">{w('no')}</option>
          </select>
        </label>
      )}
      {s === 'vehicle' && field('code', w('code'))}
      {(s === 'vehicle' || s === 'route') && (
        <>
          {select('operator_id', 'operator')}
          <label>
            {w('status')}
            <select className={style} name="active" defaultValue={val('active') || 'true'}>
              <option value="true">{w('active')}</option>
              <option value="false">{w('inactive')}</option>
            </select>
          </label>
        </>
      )}
      {s === 'route' && (
        <>
          {(['number', 'origin', 'destination', 'direction'] as const).map((k) => field(k, w(k)))}
          <label className="md:col-span-2">
            {w('shape')}
            <textarea
              dir="ltr"
              name="shape"
              className={style}
              defaultValue={val('shape')}
              rows={4}
            />
          </label>
          <fieldset className="space-y-2 md:col-span-2">
            <legend>{w('order')}</legend>
            {order.map((id, i) => (
              <div key={i} className="flex items-center gap-2">
                {i + 1}
                <select
                  aria-label={w('stop') + ' ' + (i + 1)}
                  className={style}
                  name="stops"
                  value={id}
                  required
                  onChange={(e) =>
                    setOrder(order.map((item, n) => (n === i ? e.target.value : item)))
                  }
                >
                  <option value="">—</option>
                  {rows.stop.map((o) => (
                    <option key={String(o.id)} value={String(o.id)}>
                      {name(o)}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="outline"
                  disabled={order.length <= 2}
                  onClick={() => setOrder(order.filter((_, n) => n !== i))}
                >
                  {w('remove')}
                </Button>
              </div>
            ))}
            <Button type="button" onClick={() => setOrder([...order, ''])}>
              + {w('stop')}
            </Button>
          </fieldset>
        </>
      )}
      {s === 'assign' && (
        <>
          {select(
            'driver_id',
            'review',
            rows.review.filter((o) => o.status === 'approved'),
          )}
          {select(
            'vehicle_id',
            'vehicle',
            rows.vehicle.filter(
              (o) => o.active && !rows.assign.some((a) => a.vehicle_id === o.id && !a.valid_until),
            ),
          )}
          {select(
            'route_id',
            'route',
            rows.route.filter((o) => o.active),
          )}
        </>
      )}
      <div className="flex gap-3 md:col-span-2">
        <Button type="submit" disabled={busy}>
          {t('save')}
        </Button>
        <Button type="button" variant="outline" onClick={close}>
          {t('close')}
        </Button>
      </div>
    </form>
  )
}
