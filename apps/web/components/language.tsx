import { cookies } from 'next/headers'
import { getLocale, getTranslations } from 'next-intl/server'
import { language, languages } from '@winelkar/validation'
import { Button } from '@/components/ui/button'
const names = { ar: 'العربية', fr: 'Français', en: 'English' }
async function select(data: FormData) {
  'use server'
  const locale = language.safeParse(data.get('locale')).data
  if (!locale) return
  ;(await cookies()).set('locale', locale, {
    maxAge: 31536000,
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
  })
}
export async function Language() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations()])
  return (
    <form action={select} aria-label={t('language')} className="flex flex-wrap gap-1" dir="ltr">
      {languages.map((lang) => (
        <Button
          type="submit"
          lang={lang}
          name="locale"
          value={lang}
          key={lang}
          aria-pressed={locale === lang}
          variant={locale === lang ? 'default' : 'ghost'}
          className="min-h-11"
        >
          {names[lang]}
        </Button>
      ))}
    </form>
  )
}
