// Disposable local stack only. Create fresh test accounts and verify actual Realtime frames.
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
if (!process.argv.includes('--local'))
  throw Error('Pass --local only with a disposable Supabase stack')
const env = JSON.parse(
  execFileSync('supabase', ['status', '-o', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
)
const url = 'http://127.0.0.1:54321'
if (env.API_URL !== url) throw Error('local only')
async function user() {
  const email = randomUUID() + '@example.test',
    password = randomUUID() + 'A8x!'
  const post = async (path, key, body) => {
    const res = await fetch(url + '/auth/v1/' + path, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + key },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw Error(path + res.status)
    return res.json()
  }
  const { id } = await post('admin/users', env.SERVICE_ROLE_KEY, {
    email,
    password,
    email_confirm: true,
  })
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Invalid local user')
  const { access_token } = await post('token?grant_type=password', env.PUBLISHABLE_KEY, {
    email,
    password,
  })
  return { id, email, password, token: access_token }
}
async function check() {
  const a = await user(),
    b = await user(),
    p = await user()
  const pairs = execFileSync(
    'docker',
    [
      'exec',
      '-i',
      'supabase_db_WinElKar',
      'psql',
      '-U',
      'postgres',
      '-XqAt',
      '-v',
      'ON_ERROR_STOP=1',
      '-v',
      'garden_driver=' + a.id,
      '-v',
      'palm_driver=' + b.id,
    ],
    { input: readFileSync('apps/simulator/fixtures.sql'), encoding: 'utf8' },
  )
    .trim()
    .split('\n')
  const buses = pairs.map((row, i) => {
    const [vehicle_id, trip_id] = row.split('|')
    return {
      vehicle_id,
      trip_id,
      route: i ? 'palm' : 'garden',
      speed: 36,
      token: i ? b.token : a.token,
    }
  })
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
  let proc
  try {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.route('https://tile.openstreetmap.org/**', (r) => r.abort())
    let seen = 0
    page.on('websocket', (ws) =>
      ws.on('framereceived', (e) => {
        if (String(e.payload).includes(buses[0].vehicle_id)) seen++
      }),
    )
    await page.goto('http://localhost:3100/')
    await page.getByRole('button', { name: 'English' }).click()
    await page.locator('#email').fill(p.email)
    await page.locator('#password').fill(p.password)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await page.waitForURL(/\/map$/)
    await page.waitForSelector('.maplibregl-canvas')
    proc = spawn(process.execPath, ['--experimental-strip-types', 'apps/simulator/run.mjs'], {
      env: {
        DEMO_BUSES: JSON.stringify(buses),
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: env.PUBLISHABLE_KEY,
        INTERVAL_SECONDS: '4',
      },
      stdio: 'inherit',
    })
    const pin = page.locator(`.vehicle-pin[data-vehicle="${buses[0].vehicle_id}"]`)
    await expect(pin).toBeVisible({ timeout: 15000 })
    await expect.poll(() => seen, { timeout: 10000 }).toBeGreaterThan(0)
    console.log('Realtime delivery confirmed')
    await page.waitForTimeout(1000)
    const before = await pin.getAttribute('style')
    await context.setOffline(true)
    await page.waitForTimeout(5500)
    seen = 0
    await context.setOffline(false)
    await expect.poll(() => seen, { timeout: 15000 }).toBeGreaterThan(0)
    await expect.poll(() => pin.getAttribute('style'), { timeout: 12000 }).not.toBe(before)
    await expect(pin).toHaveAccessibleName(/Simulated/)
    console.log('Reconnect and movement confirmed')
    proc.kill()
    // Other test runs may have buses at exactly the same coordinates.
    await pin.press('Enter')
    await page.getByRole('button', { name: 'Save to favorites' }).click()
    await expect(page.getByRole('button', { name: 'Remove from favorites' })).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: 'Favorites', exact: true }).click()
    await expect(page.locator('.result-row').filter({ hasText: 'D1' })).toHaveCount(1)
    await page.getByText('Report a problem', { exact: true }).click()
    await page.locator('textarea[name=body]').fill('DEMO · test report for D1')
    await page.getByRole('button', { name: 'Send report' }).click()
    await expect(page.getByText('Report sent', { exact: true })).toBeVisible()
    console.log('Account favorite persisted and report submitted')
  } finally {
    proc?.kill()
    await browser.close()
  }
}
await check()
