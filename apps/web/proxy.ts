import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { authConfig } from './lib/settings'
import { contentPolicy } from './lib/policy'
export async function proxy(request: NextRequest) {
  if (
    [
      '/offline.html',
      '/offline.js',
      '/offline.css',
      '/sw.js',
      '/icon-192.png',
      '/icon-512.png',
      '/manifest.webmanifest',
    ].includes(request.nextUrl.pathname)
  ) {
    const response = NextResponse.next()
    response.headers.set(
      'Content-Security-Policy',
      "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'",
    )
    response.headers.set('Cache-Control', 'no-cache')
    return response
  }
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const policy = contentPolicy(
    nonce,
    process.env.NODE_ENV === 'development',
    authConfig?.url,
    process.env.NEXT_PUBLIC_TILE_URL,
  )
  request.headers.set('Content-Security-Policy', policy)
  request.headers.set('x-nonce', nonce)
  let response = NextResponse.next({ request })
  if (authConfig) {
    const db = createServerClient(authConfig.url, authConfig.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(changes, headers) {
          for (const { name, value } of changes) request.cookies.set(name, value)
          response = NextResponse.next({ request })
          for (const { name, value, options } of changes) response.cookies.set(name, value, options)
          for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value)
        },
      },
    })
    await db.auth.getClaims()
  }
  response.headers.set('Cache-Control', 'private, no-store')
  response.headers.set('Content-Security-Policy', policy)
  if (request.nextUrl.protocol === 'https:')
    response.headers.set('Strict-Transport-Security', 'max-age=31536000')
  return response
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|sfax.svg).*)'] }
