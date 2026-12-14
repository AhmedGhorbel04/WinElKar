import { cookies, headers } from 'next/headers'
import { getRequestConfig } from 'next-intl/server'
import { preferredLanguage } from '@winelkar/validation'
import { messages } from './messages'
export default getRequestConfig(async () => {
  const [jar, request] = await Promise.all([cookies(), headers()])
  const locale = preferredLanguage(jar.get('locale')?.value, request.get('accept-language') ?? '')
  return { locale, messages: messages[locale], timeZone: 'Africa/Tunis' }
})
