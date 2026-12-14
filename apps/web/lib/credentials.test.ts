import { expect, it } from 'vitest'
import { credentials } from './credentials'
const form = {
  mode: 'register',
  name: 'Passenger',
  email: 'test@example.test',
  password: 'x'.repeat(14),
}
it('strips role and driver fields', () =>
  expect(credentials.parse({ ...form, role: 'ADMIN', driver: true })).toEqual(form))
it.each([{ password: 'x' }, { name: ' ' }, { email: 'bad' }, { mode: 'admin' }])(
  'rejects invalid registration %o',
  (value) => expect(credentials.safeParse({ ...form, ...value }).success).toBe(false),
)
