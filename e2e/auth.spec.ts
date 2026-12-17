import { test, expect, type APIRequestContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'

// Opt in only against the isolated local stack with Mailpit.
test.skip(process.env.TEST_LOCAL_AUTH !== '1', 'Local Supabase required')
async function emailLink(
  request: APIRequestContext,
  address: string,
  type: 'magiclink' | 'recovery',
) {
  let url = ''
  await expect
    .poll(
      async () => {
        const response = await request.get('http://127.0.0.1:54324/api/v1/messages')
        const { messages } = (await response.json()) as {
          messages: { ID: string; To: { Address: string }[] }[]
        }
        for (const message of messages.filter((m) => m.To.some((to) => to.Address === address))) {
          const mail = await request.get('http://127.0.0.1:54324/api/v1/message/' + message.ID)
          const { HTML } = (await mail.json()) as { HTML: string }
          const link = HTML.match(/href="([^"]+verify[^"]+)"/)?.[1]?.replaceAll('&amp;', '&')
          if (!link) continue
          const candidate = new URL(link)
          if (
            candidate.origin === 'http://127.0.0.1:54321' &&
            candidate.searchParams.get('type') === type
          ) {
            url = candidate.href
            return true
          }
        }
        return false
      },
      { timeout: 15000 },
    )
    .toBe(true)
  return url
}
test('instant passenger signup, staff verification, profile, logout, password login and recovery', async ({
  page,
  request,
}) => {
  test.setTimeout(90000)
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort())
  const address = 'test-' + randomUUID() + '@example.test'
  const password = randomUUID() + 'w8A'
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.locator('#name').fill('Test Passenger')
  await page.locator('#email').fill(address)
  await page.locator('#password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/map$/)
  await page.goto('/driver')
  await expect(page).toHaveURL(/\/account$/)
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/account$/)
  await expect(page.getByRole('button', { name: 'Apply to drive' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Verify staff email' }).click()
  await expect(page.getByText(/Check your inbox/)).toBeVisible()
  await page.goto(await emailLink(request, address, 'magiclink'))
  await expect(page.getByRole('button', { name: 'Apply to drive' })).toBeVisible()
  await expect(page.locator('#name')).toHaveValue('Test Passenger')
  await page.locator('#name').fill('Test Updated')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toContainText('Changes saved')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('http://localhost:3100/')
  await page.locator('#email').fill(address)
  await page.locator('#password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/map$/)
  await page.goto('/account')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('button', { name: 'Forgot password?' }).click()
  await page.locator('#email').fill(address)
  await page.getByRole('button', { name: 'Send recovery link' }).click()
  await expect(page.locator('form').getByRole('alert')).toContainText('Check your inbox')
  await page.goto(await emailLink(request, address, 'recovery'))
  await expect(page).toHaveURL(/\/account\/reset$/)
  await page.locator('#password').fill(randomUUID() + 'bY9')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page).toHaveURL(/\/account$/)
})
