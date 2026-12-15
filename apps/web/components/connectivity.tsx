'use client'
import { useEffect, useSyncExternalStore } from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'

function listen(update: () => void) {
  window.addEventListener('online', update)
  window.addEventListener('offline', update)
  return () => {
    window.removeEventListener('online', update)
    window.removeEventListener('offline', update)
  }
}
export function useOnline() {
  return useSyncExternalStore(
    listen,
    () => navigator.onLine,
    () => true,
  )
}
export function Connectivity() {
  const t = useTranslations()
  const online = useOnline()
  const path = usePathname()
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator)
      void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {})
  }, [])
  useEffect(() => {
    if (path !== '/demo' && path !== '/map') {
      try {
        sessionStorage.removeItem('wk-static-v1')
      } catch {}
    }
  }, [path])
  return online ? null : (
    <div
      role="alert"
      className="fixed inset-x-0 top-0 z-50 bg-amber-100 p-2 text-center text-sm font-bold text-amber-950"
    >
      {t('offline')} · {t('unavailable')}
    </div>
  )
}
