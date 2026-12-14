import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import { MapPin } from 'lucide-react'
import { Brand } from '@/components/brand'
import { Language } from '@/components/language'
import { AuthForm } from '@/components/auth-form'
import { authConfig } from '@/lib/settings'
import { previewEnabled } from '@/lib/preview'
import Link from 'next/link'
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>
}) {
  const { notice } = await searchParams
  const t = await getTranslations()
  return (
    <main className="mx-auto grid min-h-svh max-w-6xl items-center gap-6 px-6 py-10 md:grid-cols-2 md:gap-14">
      <section className="flex flex-col items-start gap-6">
        <Brand />
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <MapPin size={18} />
          {t('city')}
        </p>
        <h1 className="text-4xl font-bold leading-tight md:text-6xl">{t('title')}</h1>
        <Language />
        {previewEnabled() && (
          <Link
            href="/demo"
            className="inline-flex min-h-11 items-center font-bold text-primary underline"
          >
            {t('demoOnly')}
          </Link>
        )}
        {notice === 'failed' && <p role="alert">{t('failed')}</p>}
        {authConfig ? (
          <AuthForm googleEnabled={process.env.GOOGLE_AUTH_ENABLED === 'true'} />
        ) : (
          <p role="status">{t('setup')}</p>
        )}
      </section>
      <Image
        src="/sfax.svg"
        width={560}
        height={520}
        loading="eager"
        alt={t('art')}
        className="w-full rounded-[2rem]"
      />
    </main>
  )
}
