import { applyDriver, verifyStaff } from '../admin/actions'
import { word } from '../admin/words'
import { getLocale, getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { requireAccount } from '@/lib/session'
import { logout, updateProfile, deleteAccount } from '../auth/actions'
import { Language } from '@/components/language'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>
}) {
  const [{ profile, user, db }, t, { notice }] = await Promise.all([
    requireAccount(),
    getTranslations(),
    searchParams,
  ])
  const verified = (await db.rpc('staff_verified')).data
  const locale = await getLocale()
  const { data: driver } = await db.from('drivers').select('status').eq('id', user.id).maybeSingle()
  return (
    <main className="mx-auto flex max-w-lg flex-col gap-6 px-6 py-10">
      <Language />
      <Link className="text-primary underline" href="/map">
        {t('map')}
      </Link>
      <h1 className="text-3xl font-bold">{t('profile')}</h1>
      <p dir="auto">{user.email}</p>
      {notice && ['saved', 'invalid', 'failed', 'reauth', 'sent'].includes(notice) && (
        <p role="status">{t(notice)}</p>
      )}
      <form className="grid gap-4" action={updateProfile}>
        <Field>
          <FieldLabel htmlFor="name">{t('name')}</FieldLabel>
          <Input
            className="min-h-12"
            required
            name="name"
            id="name"
            maxLength={80}
            defaultValue={profile.display_name}
          />
        </Field>
        <Button className="min-h-11" type="submit">
          {t('save')}
        </Button>
      </form>
      {!verified && (profile.role === 'ADMIN' || (profile.role === 'PASSENGER' && !driver)) && (
        <form action={verifyStaff} className="grid gap-2">
          <p>{t('staffOnly')}</p>
          <Button type="submit" variant="outline">
            {t('staffMail')}
          </Button>
        </form>
      )}
      {profile.role === 'DRIVER' && (
        <Link className="underline" href="/driver">
          {t('driverPage')}
        </Link>
      )}
      {profile.role === 'PASSENGER' &&
        (verified || driver) &&
        (driver ? (
          <p>
            {word(locale, 'review')} ·{' '}
            {word(locale, driver.status === 'rejected' ? 'rejected' : 'pending')}
          </p>
        ) : (
          <form action={applyDriver}>
            <Button variant="outline" type="submit">
              {word(locale, 'apply')}
            </Button>
          </form>
        ))}
      <Link href="/account/reset">{t('reset')}</Link>
      {profile.role === 'ADMIN' && verified && <Link href="/admin">{t('admin')}</Link>}
      <form action={logout}>
        <Button type="submit" className="min-h-11" variant="outline">
          {t('signout')}
        </Button>
      </form>
      {profile.role === 'PASSENGER' && (
        <details>
          <summary className="cursor-pointer text-destructive">{t('remove')}</summary>
          <form action={deleteAccount} className="grid gap-4 py-4">
            <label>
              <input type="checkbox" name="confirm" required /> {t('confirm')}
            </label>
            <Button type="submit" variant="destructive" className="min-h-11">
              {t('remove')}
            </Button>
          </form>
        </details>
      )}
    </main>
  )
}
