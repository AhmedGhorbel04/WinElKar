import { NextResponse } from 'next/server'
import { database } from './session'
import { appOrigin } from './settings'
export async function callback(request: Request, destination: '/map' | '/account/reset') {
  const code = new URL(request.url).searchParams.get('code')
  const db = await database(true)
  const valid = code && !(await db.auth.exchangeCodeForSession(code)).error
  const verified = valid && destination === '/map' && (await db.rpc('confirm_staff')).data
  const response = NextResponse.redirect(
    new URL(verified ? '/account' : valid ? destination : '/?notice=failed', appOrigin()),
  )
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}
