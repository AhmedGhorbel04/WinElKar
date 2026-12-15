import { Connectivity } from '@/components/connectivity'
export const viewport = { themeColor: '#065f46' }
import './globals.css'
import { getLocale } from 'next-intl/server'
import { NextIntlClientProvider } from 'next-intl'
export const metadata = {
  title: 'WinElKar · وين الكار',
  icons: { icon: '/icon-192.png', apple: '/icon-192.png' },
  description: 'WinElKar · Bus routes, stops and journey planning in Sfax, Tunisia.',
}
export default async function Layout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <body>
        <NextIntlClientProvider>
          <Connectivity />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
