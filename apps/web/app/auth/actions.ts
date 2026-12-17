'use server'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { credentials, displayName } from '@/lib/credentials'
import { database, requireAccount } from '@/lib/session'
import { appOrigin } from '@/lib/settings'

export async function authenticate(input: unknown) {
  const parsed = credentials.safeParse(input)
  if (!parsed.success) return 'invalid'
  const db = await database(true)
  const data = parsed.data
  switch (data.mode) {
    case 'login': {
      const { error } = await db.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      })
      if (error) return 'failed'
      redirect('/map')
    }
    case 'register': {
      const { data: registration, error } = await db.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: { display_name: data.name, language: await getLocale() },
          emailRedirectTo: appOrigin() + '/auth/callback',
        },
      })
      if (registration?.session && !error) redirect('/map')
      return error ? 'failed' : 'sent'
    }
    case 'forgot': {
      const { error } = await db.auth.resetPasswordForEmail(data.email, {
        redirectTo: appOrigin() + '/auth/recover',
      })
      return error ? 'failed' : 'sent'
    }
    case 'reset': {
      const {
        data: { user },
      } = await db.auth.getUser()
      if (!user) return 'failed'
      const { error } = await db.auth.updateUser({ password: data.password })
      if (error) return 'failed'
      redirect('/account')
    }
  }
}
export async function google() {
  if (process.env.GOOGLE_AUTH_ENABLED !== 'true') redirect('/?notice=failed')
  const db = await database(true)
  const { data, error } = await db.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: appOrigin() + '/auth/callback' },
  })
  if (error || !data.url) redirect('/?notice=failed')
  redirect(data.url)
}
export async function logout() {
  const db = await database(true)
  const { error } = await db.auth.signOut({ scope: 'local' })
  if (error) redirect('/account?notice=failed')
  redirect('/')
}
export async function updateProfile(form: FormData) {
  const { db, user } = await requireAccount(true)
  const name = displayName.safeParse(form.get('name'))
  if (!name.success) redirect('/account?notice=invalid')
  const { error } = await db
    .from('profiles')
    .update({ display_name: name.data, preferred_language: await getLocale() })
    .eq('id', user.id)
  redirect('/account?notice=' + (error ? 'failed' : 'saved'))
}
export async function deleteAccount(form: FormData) {
  const { db, profile } = await requireAccount(true)
  if (form.get('confirm') !== 'on' || profile.role !== 'PASSENGER')
    redirect('/account?notice=failed')
  const { error } = await db.rpc('remove_my_account')
  if (error) redirect('/account?notice=reauth')
  await db.auth.signOut({ scope: 'local' })
  redirect('/')
}
