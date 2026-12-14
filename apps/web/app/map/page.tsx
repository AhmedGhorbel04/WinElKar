import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { requireAccount } from '@/lib/session'
import { Brand } from '@/components/brand'
export default async function MapPage() {
  await requireAccount()
  const t = await getTranslations()
  return (
    <main className="mx-auto grid max-w-xl gap-5 p-8">
      <Brand />
      <Link href="/account">{t('profile')}</Link>
      <p>{t('noService')}</p>
    </main>
  )
}
