import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createServerClient } from '@supabase/ssr'
import type { Database } from '@winelkar/database'
import { authConfig } from './settings'

export async function database(writable = false) {
  if (!authConfig) redirect('/?notice=setup')
  const jar = await cookies()
  return createServerClient<Database>(authConfig.url, authConfig.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(changes) {
        if (writable) for (const { name, value, options } of changes) jar.set(name, value, options)
      },
    },
  })
}
export async function requireAccount(writable = false) {
  const db = await database(writable)
  const {
    data: { user },
  } = await db.auth.getUser()
  if (!user) redirect('/')
  const { data: profile } = await db
    .from('profiles')
    .select('id,role,display_name,preferred_language')
    .eq('id', user.id)
    .single()
  if (!profile) redirect('/?notice=failed')
  return { db, user, profile }
}
export async function requireAdmin() {
  const account = await requireAccount()
  if (account.profile.role !== 'ADMIN') redirect('/account')
  if (!(await account.db.rpc('staff_verified')).data) redirect('/account')
  const { data } = await account.db.auth.mfa.getAuthenticatorAssuranceLevel()
  if (data?.currentLevel !== 'aal2') redirect('/account/mfa')
  return account
}
