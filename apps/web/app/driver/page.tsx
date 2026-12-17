import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { z } from 'zod'
import { requireAccount } from '@/lib/session'
import { Language } from '@/components/language'
import { DriverPanel } from './panel'

const duties = z.array(
  z.object({
    assignment: z.uuid(),
    vehicle: z.uuid(),
    code: z.string(),
    line: z.string(),
    destination: z.string(),
    trip: z.uuid().nullable(),
    started: z.string().nullable(),
    eligible: z.boolean(),
  }),
)
export default async function DriverPage() {
  const { db, profile } = await requireAccount()
  if (profile.role !== 'DRIVER') redirect('/account')
  const t = await getTranslations()
  const result = await db.rpc('driver_duties')
  const parsed = duties.safeParse(result.data)
  return (
    <main className="mx-auto grid max-w-lg gap-6 px-5 py-10">
      <Language />
      <Link className="underline" href="/account">
        {t('profile')}
      </Link>
      <h1 className="text-3xl font-bold">{t('driverPage')}</h1>
      {result.error || !parsed.success ? (
        <p role="alert">{t('failed')}</p>
      ) : (
        <DriverPanel duties={parsed.data} />
      )}
    </main>
  )
}
