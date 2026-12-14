import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import { MapPin } from 'lucide-react'
import { Brand } from '@/components/brand'
import { Language } from '@/components/language'
export default async function Home() {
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
        <p className="text-muted-foreground">{t('intro')}</p>
        <Language />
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
