'use client'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations()
  return (
    <main className="mx-auto grid max-w-md gap-6 p-8">
      <p role="alert">{t('failed')}</p>
      <Button onClick={reset} className="min-h-11">
        {t('retry')}
      </Button>
    </main>
  )
}
