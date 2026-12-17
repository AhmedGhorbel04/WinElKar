type Environment = Record<string, string | undefined>

function publicOrigin(value: string | undefined, setting: string) {
  const url = value && URL.canParse(value) ? new URL(value) : null
  if (
    !url ||
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    !url.hostname.includes('.') ||
    url.hostname.endsWith('.localhost') ||
    /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)
  )
    throw Error('Set ' + setting + ' to a public HTTPS origin without a path.')
  return url.origin
}

// Hosting providers supply the canonical domain during the build. Never trust a request Host
// header or a preview URL for a password reset or staff verification redirect.
export function hostingOrigin(env: Environment) {
  const netlify = env.NETLIFY === 'true' && env.CONTEXT === 'production'
  const vercel = env.VERCEL_ENV === 'production'
  if (!netlify && !vercel) return undefined
  if (env.DEMO_MODE === 'true') throw Error('Disable DEMO_MODE before publishing.')
  const domain = env.VERCEL_PROJECT_PRODUCTION_URL
  const site = env.APP_URL || (netlify ? env.URL : domain && 'https://' + domain)
  const origin = publicOrigin(site, 'APP_URL')
  publicOrigin(env.NEXT_PUBLIC_SUPABASE_URL, 'NEXT_PUBLIC_SUPABASE_URL')
  if (!/^sb_publishable_[\w-]+$/.test(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ''))
    throw Error('Set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to the hosted publishable key.')
  const tiles = env.NEXT_PUBLIC_TILE_URL
  if (tiles || env.NEXT_PUBLIC_TILE_ATTRIBUTION) {
    if (
      !tiles ||
      !URL.canParse(tiles) ||
      new URL(tiles).protocol !== 'https:' ||
      !['{x}', '{y}', '{z}'].every((part) => tiles.includes(part)) ||
      !env.NEXT_PUBLIC_TILE_ATTRIBUTION?.trim()
    )
      throw Error('Configure both an HTTPS raster tile template and provider attribution.')
  }
  return origin
}
