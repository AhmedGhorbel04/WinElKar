import { execFileSync } from 'node:child_process'
import { randomUUID, createHmac } from 'node:crypto'
import { chromium, expect } from '@playwright/test'
if (!process.argv.includes('--local')) throw Error('Use --local with a disposable stack only')
const cfg = JSON.parse(
  execFileSync('supabase', ['status', '-o', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
)
const url = 'http://127.0.0.1:54321'
if (cfg.API_URL !== url) throw Error('Local Supabase required')
const email = randomUUID() + '@example.test',
  password = randomUUID() + 'Aa9!'
const result = await fetch(url + '/auth/v1/admin/users', {
  method: 'POST',
  redirect: 'error',
  headers: {
    apikey: cfg.SERVICE_ROLE_KEY,
    Authorization: 'Bearer ' + cfg.SERVICE_ROLE_KEY,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ email, password, email_confirm: true }),
})
if (!result.ok) throw Error('Local user provisioning failed')
const { id } = await result.json()
if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Invalid user')
function role(value) {
  execFileSync(
    'docker',
    [
      'exec',
      '-i',
      'supabase_db_WinElKar',
      'psql',
      '-U',
      'postgres',
      '-Xq',
      '-v',
      'ON_ERROR_STOP=1',
    ],
    {
      input: `insert into private.staff_mail(id,email) select id,email from auth.users where id='${id}' on conflict do nothing; update profiles set role='${value}' where id='${id}'`,
    },
  )
}
function code(secret) {
  const bits = [...secret]
    .map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'))
    .join('')
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)))
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)))
  const digest = createHmac('sha1', key).update(counter).digest()
  return String((digest.readUInt32BE(digest[19] & 15) & 0x7fffffff) % 1000000).padStart(6, '0')
}
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
try {
  role('ADMIN')
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.route('https://tile.openstreetmap.org/**', (r) => r.abort())
  page.setDefaultTimeout(12000)
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.goto('http://localhost:3100/')
  await button('English').click()
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(password)
  await button('Sign in').click()
  await page.waitForURL(/\/map$/)
  await page.goto('http://localhost:3100/admin')
  await page.waitForURL(/\/account\/mfa$/)
  const qr = page.getByRole('img', { name: 'Scan this code in your authenticator app.' })
  await button('Set up authenticator').click()
  await expect(qr).toBeVisible()
  await qr.evaluate((image) => image.decode())
  await page.reload()
  const enrollment = page.waitForResponse(
    (r) => r.url() === url + '/auth/v1/factors' && r.request().method() === 'POST',
  )
  await button('Set up authenticator').click()
  const response = await enrollment
  if (!response.ok()) throw Error('Retry enrollment failed with HTTP ' + response.status())
  await expect(qr).toBeVisible()
  await qr.evaluate((image) => image.decode())
  const { totp } = await response.json()
  await page.locator('input[name=code]').fill(code(totp.secret))
  await button('Verify code').click()
  await page.waitForURL(/\/admin$/)
  await page.goto('http://localhost:3100/account/mfa')
  await expect(page.locator('input[name=code]')).toBeVisible()
  await expect(qr).toHaveCount(0)
  await page.goto('http://localhost:3100/admin')
  await button('Operators').click()
  await button('+ New').click()
  const name = 'DEMO ' + randomUUID()
  await page.locator('input[name=name]').fill(name)
  page.on('dialog', (d) => d.accept())
  await button('Save').click()
  await expect(page.getByRole('status').filter({ hasText: 'Changes saved' })).toHaveText(
    'Changes saved',
  )
  await page.getByRole('searchbox').fill(name)
  await expect(page.getByRole('cell', { name })).toBeVisible()
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    throw Error('Overflow')
  console.log('Admin MFA, operator creation, filtering and mobile layout passed')
} finally {
  role('PASSENGER')
  await browser.close()
}
