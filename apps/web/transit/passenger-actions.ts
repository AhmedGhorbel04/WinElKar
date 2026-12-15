'use server'
import { z } from 'zod'
import { requireAccount } from '@/lib/session'
export async function favorite(id: string, stop: boolean, save: boolean) {
  if (!z.tuple([z.uuid(), z.boolean(), z.boolean()]).safeParse([id, stop, save]).success)
    return false
  const { db, user } = await requireAccount(true)
  const key = stop ? 'stop_id' : 'route_id'
  const { error } = save
    ? await db
        .from('favorites')
        .insert({ user_id: user.id, stop_id: stop ? id : null, route_id: stop ? null : id })
    : await db.from('favorites').delete().eq('user_id', user.id).eq(key, id)
  return !error || error.code === '23505'
}
export async function report(body: string) {
  const result = z.string().trim().min(3).max(1000).safeParse(body)
  if (!result.success) return false
  const { db, user } = await requireAccount(true)
  return !(await db.from('reports').insert({ user_id: user.id, body: result.data })).error
}
