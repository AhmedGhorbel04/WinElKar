import { useEffect, useRef } from 'react'
import type { Language } from '@winelkar/validation'
import type { Network } from './network'

// Store only the names visible in this tab. Never serialize fixes, coordinates, users or reports.
export function useTimetable(initial: Network, locale: Language, favorites: string[]) {
  const loaded = useRef(0)
  useEffect(() => {
    if (!loaded.current) loaded.current = Date.now()
    const items = [...initial.lines, ...initial.stops]
      .map((item) => ({
        star: favorites.includes(item.id),
        name: ('number' in item ? item.number + ' · ' : '') + item.names[locale],
      }))
      .sort((a, b) => Number(b.star) - Number(a.star))
    try {
      sessionStorage.setItem(
        'wk-static-v1',
        JSON.stringify({ locale, demo: initial.demo, time: loaded.current, items }),
      )
    } catch {}
  }, [initial, locale, favorites])
}
