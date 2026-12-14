import { requireAdmin } from '@/lib/session'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
export default async function Admin() {
  await requireAdmin()
  const t = await getTranslations()
  return (
    <main className="p-6">
      <h1>{t('admin')}</h1>
      <Link href="/account">{t('profile')}</Link>
    </main>
  )
}
