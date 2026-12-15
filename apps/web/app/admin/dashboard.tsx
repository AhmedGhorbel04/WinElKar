'use client'
import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { manage } from './actions'
import { word, type Word } from './words'
import { thresholds } from '@/transit/tracking'
import { Editor } from './editor'

export type Row = Record<string, unknown>
export type Section =
  | 'user'
  | 'review'
  | 'city'
  | 'operator'
  | 'vehicle'
  | 'stop'
  | 'route'
  | 'assign'
  | 'trip'
  | 'fleet'
  | 'resolve'
  | 'audit'
export type Rows = Record<Section, Row[]>
const tabs: Section[] = [
  'user',
  'review',
  'city',
  'operator',
  'vehicle',
  'stop',
  'route',
  'assign',
  'trip',
  'fleet',
  'resolve',
  'audit',
]
export function Dashboard({ locale, rows }: { locale: string; rows: Rows }) {
  const w = (k: Word) => word(locale, k),
    t = useTranslations()
  const [section, setSection] = useState<Section | 'home'>('home')
  const [query, filter] = useState(''),
    [page, jump] = useState(0),
    [reverse, sort] = useState(false)
  const [editing, edit] = useState<Row | null>(null)
  const [message, notify] = useState(''),
    [busy, transition] = useTransition()
  const router = useRouter()
  const [now, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => {
      tick(Date.now())
      if (!editing) router.refresh()
    }, 15000)
    const first = setTimeout(() => tick(Date.now()), 0)
    return () => {
      clearInterval(timer)
      clearTimeout(first)
    }
  }, [router, editing])
  function open(s: Section | 'home') {
    setSection(s)
    edit(null)
    filter('')
    jump(0)
    sort(false)
    notify('')
  }
  function submit(form: FormData) {
    if (!window.confirm(w('confirm'))) return
    transition(async () => {
      try {
        if (await manage(form)) {
          edit(null)
          notify(t('saved'))
          router.refresh()
          return
        }
      } catch {}
      notify(w('problem'))
    })
  }
  function command(kind: string, id: unknown, label: Word, status?: string) {
    const form = new FormData()
    form.set('kind', kind)
    form.set('id', String(id))
    if (status) form.set('status', status)
    return (
      <Button disabled={busy} variant="outline" onClick={() => submit(form)}>
        {w(label)}
      </Button>
    )
  }
  const users = new Map(rows.user.map((u) => [u.id, String(u.display_name)]))
  const vehicles = new Map(rows.vehicle.map((v) => [v.id, String(v.code)]))
  const routes = new Map(rows.route.map((l) => [l.id, String(l.number) + ' · ' + l.direction]))
  const date = (value: unknown) =>
    new Date(String(value)).toLocaleString(locale, { timeZone: 'Africa/Tunis' })
  function state(p: Row) {
    if (p.source === 'simulator') return 'simulated'
    const age = (now - Date.parse(String(p.recorded_at))) / 1000
    return !now || age >= thresholds.offline
      ? 'offline'
      : age > thresholds.delayed
        ? 'stale'
        : age > thresholds.live
          ? 'delayed'
          : 'live'
  }
  function describe(s: Section, r: Row): string[] {
    const bus = vehicles.get(r.vehicle_id) ?? '—',
      driver = users.get(r.driver_id) ?? '—'
    const name = String(r['name_' + locale] ?? r.name ?? r.code ?? '')
    const active = w(r.active ? 'active' : 'inactive')
    switch (s) {
      case 'user':
        return [String(r.display_name), String(r.role), date(r.created_at)]
      case 'review':
        return [users.get(r.id) ?? '—', w(r.status as Word), date(r.created_at)]
      case 'vehicle':
        return [name, active]
      case 'route':
        return [r.number + ' · ' + name, active, String(r.direction)]
      case 'stop':
      case 'city':
        return [name, String(r.latitude) + ' / ' + r.longitude]
      case 'operator':
        return [name, '']
      case 'assign':
        return [
          driver + ' · ' + bus,
          routes.get(r.route_id) ?? '—',
          r.valid_until ? date(r.valid_until) : w('active'),
        ]
      case 'trip':
        return [driver + ' · ' + bus, r.ended_at ? w('closed') : w('active'), date(r.started_at)]
      case 'fleet':
        return [bus + ' · ' + routes.get(r.route_id), t(state(r)), date(r.recorded_at)]
      case 'resolve':
        return [String(r.body), w(r.resolved ? 'done' : 'pending'), date(r.created_at)]
      case 'audit':
        return [
          users.get(r.actor_id) ?? '—',
          r.operation + ' · ' + r.resource + ' · ' + r.resource_id,
          date(r.created_at),
        ]
    }
  }
  const editable = (s: Section) => ['city', 'operator', 'stop', 'vehicle', 'route'].includes(s)
  function table(s: Section, summary = false) {
    const matching = rows[s]
      .map((row) => ({ row, cells: describe(s, row) }))
      .filter((item) => summary || item.cells.join(' ').toLowerCase().includes(query.toLowerCase()))
    if (reverse && !summary) matching.reverse()
    const start = summary ? 0 : page * 10
    return (
      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="overflow-auto">
          <table className="w-full text-start text-sm">
            <caption className="p-4 text-start text-lg font-bold">
              {w(s)} · {matching.length}
            </caption>
            <thead className="bg-muted">
              <tr>
                {(['name', 'status', 'date', 'actions'] as const).map((k) => (
                  <th key={k} className="p-3 text-start">
                    {w(k)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matching.slice(start, start + (summary ? 4 : 10)).map(({ row: r, cells }) => (
                <tr key={String(r.id)} className="border-t">
                  {[0, 1, 2].map((i) => (
                    <td className="max-w-sm break-words p-3" key={i} dir="auto">
                      {cells[i]}
                    </td>
                  ))}
                  <td className="p-2">
                    <div className="flex flex-wrap gap-2">
                      {editable(s) && (
                        <Button variant="outline" onClick={() => edit(r)}>
                          {w('edit')}
                        </Button>
                      )}
                      {s === 'review' && r.status === 'pending' && (
                        <>
                          {command(s, r.id, 'approve', 'approved')}
                          {command(s, r.id, 'reject', 'rejected')}
                        </>
                      )}
                      {s === 'assign' && !r.valid_until && command('release', r.id, 'release')}
                      {s === 'resolve' && !r.resolved && command(s, r.id, 'done')}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!matching.length && <p className="p-4">{w('empty')}</p>}
        {!summary && matching.length > 10 && (
          <div className="flex gap-3 p-3">
            <Button disabled={!page} onClick={() => jump(page - 1)}>
              {w('back')}
            </Button>
            <Button disabled={start + 10 >= matching.length} onClick={() => jump(page + 1)}>
              {w('more')}
            </Button>
          </div>
        )}
      </section>
    )
  }
  const counts: [string, number, Section][] = [
    [w('passengers'), rows.user.filter((r) => r.role === 'PASSENGER').length, 'user'],
    [w('approved'), rows.review.filter((r) => r.status === 'approved').length, 'review'],
    [w('vehicle'), rows.vehicle.filter((v) => v.active).length, 'vehicle'],
    [w('running'), rows.trip.filter((r) => !r.ended_at).length, 'trip'],
    [t('live'), rows.fleet.filter((r) => state(r) === 'live').length, 'fleet'],
    [t('stale'), rows.fleet.filter((r) => state(r) === 'stale').length, 'fleet'],
    [
      t('offline'),
      rows.vehicle.filter(
        (v) => v.active && !rows.fleet.some((p) => p.id === v.id && state(p) !== 'offline'),
      ).length,
      'fleet',
    ],
    [w('resolve'), rows.resolve.filter((r) => !r.resolved).length, 'resolve'],
  ]
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{t('admin')}</h1>
        <div className="flex gap-4 text-primary">
          <Link href="/map">{t('map')}</Link>
          <Link href="/account">{w('settings')}</Link>
          <button onClick={() => router.refresh()}>{w('refresh')}</button>
        </div>
      </div>
      <nav className="flex flex-wrap gap-1">
        {(['home', ...tabs] as const).map((k) => (
          <Button
            key={k}
            aria-pressed={k === section}
            variant={section === k ? 'default' : 'outline'}
            className="min-h-11"
            onClick={() => open(k)}
          >
            {w(k)}
          </Button>
        ))}
      </nav>
      {message && <p role="status">{message}</p>}
      {section === 'home' ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {counts.map(([label, value, k]) => (
              <button
                key={label}
                onClick={() => open(k)}
                className="rounded-2xl border bg-card p-4 text-start hover:border-primary"
              >
                <span className="block text-sm">{label}</span>
                <strong className="text-3xl text-primary">{value}</strong>
              </button>
            ))}
          </div>
          {table('resolve', true)}
          {table('audit', true)}
        </>
      ) : editing ? (
        <Editor
          key={String(editing.id)}
          section={section}
          rows={rows}
          row={editing}
          locale={locale}
          submit={submit}
          busy={busy}
          close={() => edit(null)}
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <input
              className="min-h-11 rounded-xl border px-4"
              type="search"
              aria-label={w('filter')}
              placeholder={w('filter')}
              value={query}
              onChange={(e) => {
                filter(e.target.value)
                jump(0)
              }}
            />
            <Button
              variant="outline"
              onClick={() => {
                sort(!reverse)
                jump(0)
              }}
            >
              {w('sort')}
            </Button>
            {(editable(section) || section === 'assign') && (
              <Button onClick={() => edit({})}>+ {w('add')}</Button>
            )}
          </div>
          {table(section)}
        </>
      )}
    </>
  )
}
