import { expect, it } from 'vitest'
import { pages } from './pages'
it('loads ordered records past the API cap and rejects partial results', async () => {
  const rows = Array.from({ length: 1002 }, (_, i) => i)
  expect((await pages(async (a, b) => ({ data: rows.slice(a, b + 1), error: null }))).data).toEqual(
    rows,
  )
  await expect(
    pages(async (a, b) => ({ data: rows.slice(a, b + 1), error: a ? true : null })),
  ).rejects.toThrow()
})
