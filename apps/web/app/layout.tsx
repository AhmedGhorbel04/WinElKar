import './globals.css'
import { getLocale } from 'next-intl/server'
import { NextIntlClientProvider } from 'next-intl'
export const metadata = { title: 'WinElKar · وين الكار' }
export default async function Layout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
