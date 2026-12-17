import { useEffect, useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@winelkar/database'
import { authConfig } from '@/lib/settings'
import type { Network } from './network'
import { columns, position } from './tracking'
import { simulate } from './simulation'

export function useTracking(initial: Network) {
  const [network, setNetwork] = useState(initial)
  useEffect(() => {
    if (initial.demo) {
      const start = Date.now()
      const timer = setInterval(() => {
        const now = Date.now()
        const fixes = initial.fixes.map((f) => {
          const line = initial.lines.find((l) => l.id === f.route)!
          const index = line.path.findIndex((p) => p[0] === f.point[0] && p[1] === f.point[1])
          const path = line.path.slice(index)
          return {
            ...f,
            ...simulate(
              { ...line, path },
              initial.stops,
              (now - start) / 1000,
              f.speed ?? 20,
              true,
            ),
            recorded: new Date(now).toISOString(),
          }
        })
        setNetwork({ ...initial, fixes })
      }, 3000)
      return () => clearInterval(timer)
    }
    if (!authConfig || !initial.lines.length) return
    const db = createBrowserClient<Database>(authConfig.url, authConfig.key)
    const routes = initial.lines.map((l) => l.id)
    let closed = false,
      running = false,
      pending = false
    let timer: ReturnType<typeof setTimeout> | undefined
    // Coalesce bursts and reconcile deletes, route changes and missed events on reconnect.
    async function refresh() {
      if (closed || !navigator.onLine) return
      if (running) {
        pending = true
        return
      }
      running = true
      try {
        let query = db.from('live_positions').select(columns).in('route_id', routes)
        if (!initial.allowSimulation) query = query.neq('source', 'simulator')
        const [positions, directory] = await Promise.all([
          query,
          initial.city ? db.rpc('bus_directory', { city: initial.city }) : null,
        ])
        if (!closed && positions.data) {
          const fixes = positions.data.map(position)
          setNetwork((prev) => ({ ...initial, fixes, buses: directory?.data ?? prev.buses }))
        }
      } finally {
        running = false
        if (pending) {
          pending = false
          schedule()
        }
      }
    }
    function schedule() {
      if (closed || timer) return
      timer = setTimeout(() => {
        timer = undefined
        void refresh()
      }, 500)
    }
    const channel = db.channel('sfax-positions')
    // Realtime limits IN filters to 100 values. Deletes carry only the primary key.
    for (let i = 0; i < routes.length; i += 75) {
      const filter = 'route_id=in.(' + routes.slice(i, i + 75).join(',') + ')'
      channel.on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'live_positions', filter },
        schedule,
      )
      channel.on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'live_positions', filter },
        schedule,
      )
    }
    channel.on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'live_positions' },
      schedule,
    )
    // Authenticate before the first join so Realtime evaluates RLS as the passenger.
    async function subscribe() {
      await db.realtime.setAuth()
      if (closed) return
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') schedule()
      })
    }
    void subscribe().catch(schedule)
    const fallback = setInterval(schedule, 30000)
    window.addEventListener('online', schedule)
    return () => {
      closed = true
      clearInterval(fallback)
      clearTimeout(timer)
      window.removeEventListener('online', schedule)
      void db.removeChannel(channel)
    }
  }, [initial])
  return network
}
