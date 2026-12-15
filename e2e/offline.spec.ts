import { test, expect } from '@playwright/test'
test('offers an installable manifest and a static offline fallback without GPS', async ({
  page,
  context,
}) => {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
  await page.goto('/demo')
  await page.getByRole('button', { name: 'English' }).click()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  const manifest = await (await page.request.get('/manifest.webmanifest')).json()
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512'])
  await expect(page.locator('.vehicle-pin')).toHaveCount(2)
  await page.locator('.vehicle-pin').filter({ hasText: 'D1' }).click()
  await page.getByRole('button', { name: 'Save to favorites' }).click()
  await expect
    .poll(() => page.evaluate(() => sessionStorage.getItem('wk-static-v1')))
    .toContain('"star":true')
  const cached = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (k) =>
          (await (await caches.open(k)).keys()).map((req) => new URL(req.url).pathname),
        ),
      )
    ).flat(),
  )
  expect(cached.sort()).toEqual([
    '/icon-192.png',
    '/icon-512.png',
    '/manifest.webmanifest',
    '/offline.css',
    '/offline.html',
    '/offline.js',
  ])
  await context.setOffline(true)
  await expect(page.getByRole('alert').filter({ hasText: /Offline/ })).toBeVisible()
  await expect(page.locator('.vehicle-pin')).toHaveCount(0)
  await page.reload()
  await expect(page.getByText(/Live positions unavailable/)).toBeVisible()
  await expect(page.getByText(/★ D1.*Coral line/)).toBeVisible()
  await expect(page.locator('#stamp')).toContainText('DEMO')
  await context.setOffline(false)
  await page.reload()
  await expect(page.locator('.vehicle-pin')).toHaveCount(2)
})
