import { test, expect } from '@playwright/test'
// Browser tests exercise the local style only. Never generate automated traffic to public tiles.
test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
})
test('fixture preview searches stops in Arabic and French, selects a line and handles location denial', async ({
  page,
  context,
}) => {
  await context.clearPermissions()
  await page.goto('/demo')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByText('DEMO · Fictional lines and vehicles')).toBeVisible()
  const search = page.getByRole('searchbox')
  await search.fill('بَاب القمر')
  await page.getByRole('button', { name: 'Moon Gate', exact: true }).last().click()
  await expect(page.getByRole('heading', { name: 'Moon Gate' })).toBeVisible()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await search.fill('etoiles')
  await expect(page.getByRole('button', { name: /D2.*Palm line/ }).last()).toBeVisible()
  await search.fill('D1')
  await page
    .getByRole('button', { name: /D1.*Coral line/ })
    .last()
    .click()
  await expect(page.getByRole('heading', { name: 'Coral line' })).toBeVisible()
  await page.getByRole('button', { name: 'Find my location' }).last().click()
  await expect(page.getByText(/Location unavailable/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('canvas, numbered markers, recenter and RTL', async ({ page, context }) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ longitude: 10.76, latitude: 34.74, accuracy: 24 })
  await page.goto('/demo')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('.maplibregl-canvas')).toBeVisible()
  const bounds = await page.locator('.maplibregl-map').boundingBox()
  expect(bounds?.height).toBeGreaterThan(180)
  await expect(page.locator('.vehicle-pin')).toHaveCount(2)
  await page.locator('.vehicle-pin').filter({ hasText: 'D1' }).click()
  await expect(page.getByText(/Next stop.*Moon Gate/)).toBeVisible()
  await page.getByRole('button', { name: 'Find my location' }).last().click()
  await expect(page.locator('.location-dot')).toBeVisible()
  await page.getByRole('button', { name: 'العربية' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
