import { z } from 'zod'
export const authConfig = z
  .object({
    url: z.url(),
    key: z.string().min(1).startsWith('sb_publishable_'),
  })
  .safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  }).data
export function appOrigin() {
  const origin = new URL(
    process.env.WINELKAR_PUBLIC_ORIGIN || process.env.APP_URL || 'http://localhost:3000',
  )
  if (origin.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(origin.hostname))
    throw new Error('HTTPS required')
  return origin.origin
}
