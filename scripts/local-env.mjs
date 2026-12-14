import { execSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
// Read the CLI response in memory. Never log its contents or include privileged keys.
const raw = execSync('npx --yes supabase@3.6.0 status -o env', { encoding: 'utf8' })
const env = Object.fromEntries(
  [...raw.matchAll(/^(\w+)="?([^"\r\n]+)"?\r?$/gm)].map(([, k, v]) => [k, v]),
)
const key = env.PUBLISHABLE_KEY
if (
  !key?.startsWith('sb_publishable_') ||
  !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(env.API_URL)
)
  throw Error('Expected a local Supabase URL and publishable key')
writeFileSync(
  'apps/web/.env.local',
  [
    'APP_URL=http://localhost:3000',
    'NEXT_PUBLIC_SUPABASE_URL=' + env.API_URL,
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=' + key,
    'DEMO_MODE=true',
    'NEXT_PUBLIC_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    'NEXT_PUBLIC_TILE_ATTRIBUTION=contributors',
    '',
  ].join('\n'),
  { flag: 'wx', mode: 0o600 },
)
console.log('Created apps/web/.env.local with local public settings.')
