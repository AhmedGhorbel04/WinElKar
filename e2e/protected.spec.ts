import { expect, test } from '@playwright/test'
test('serves private pages with fresh script nonces', async ({ request }) => {
  const first = await request.get('/')
  const second = await request.get('/')
  const policy = first.headers()['content-security-policy']
  expect(policy).toContain("'nonce-")
  expect(policy).not.toBe(second.headers()['content-security-policy'])
  expect(first.headers()['cache-control']).toContain('no-store')
})
test('anonymous visitors cannot access protected pages', async ({ page }) => {
  for (const path of ['/map', '/admin', '/account', '/account/reset', '/account/mfa']) {
    await page.goto(path)
    await expect(page).toHaveURL(/localhost:3100\/(\?notice=setup)?$/)
  }
})
