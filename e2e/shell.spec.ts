import { test, expect } from '@playwright/test'
test('persists language and fits the screen', async ({ page }) => {
  await page.goto('/')
  for (const [name, locale] of [
    ['العربية', 'ar'],
    ['Français', 'fr'],
    ['English', 'en'],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', locale)
    await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
    await page.reload()
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
