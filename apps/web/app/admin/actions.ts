'use server'
import { requireAdmin, requireAccount } from '@/lib/session'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { appOrigin } from '@/lib/settings'

export async function verifyStaff() {
  const { db, user } = await requireAccount(true)
  if (!user.email) redirect('/account?notice=failed')
  const { error } = await db.auth.signInWithOtp({
    email: user.email,
    options: { shouldCreateUser: false, emailRedirectTo: appOrigin() + '/auth/callback' },
  })
  redirect('/account?notice=' + (error ? 'failed' : 'sent'))
}
export async function applyDriver() {
  const { db, user, profile } = await requireAccount(true)
  if (profile.role !== 'PASSENGER') redirect('/account')
  const { error } = await db.from('drivers').insert({ id: user.id })
  redirect('/account?notice=' + (error ? 'failed' : 'saved'))
}
const kind = z.enum([
  'operator',
  'city',
  'vehicle',
  'stop',
  'route',
  'review',
  'assign',
  'release',
  'resolve',
])
const path = z.object({
  type: z.literal('LineString'),
  coordinates: z
    .array(z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]))
    .min(2)
    .max(5000),
})
export async function manage(form: FormData) {
  const { db } = await requireAdmin()
  const op = kind.safeParse(form.get('kind'))
  if (!op.success) return false
  const fields: Record<string, string | string[] | { type: string; coordinates: number[][] }> = {}
  for (const [key, value] of form) {
    if (key.startsWith('$') || key === 'kind' || key === 'stops' || key === 'shape') continue
    if (typeof value !== 'string' || value.length > 120) return false
    if ((key === 'id' || key.endsWith('_id')) && !z.uuid().safeParse(value).success) return false
    fields[key] = value.trim()
  }
  if (op.data === 'route') {
    const stops = z.array(z.uuid()).min(2).max(500).safeParse(form.getAll('stops'))
    if (!stops.success) return false
    fields.stops = stops.data
    const raw = String(form.get('shape') ?? '').trim()
    if (raw) {
      try {
        fields.shape = path.parse(JSON.parse(raw))
      } catch {
        return false
      }
    }
  }
  const { error } = await db.rpc('manage_transit', { kind: op.data, fields })
  return !error
}
