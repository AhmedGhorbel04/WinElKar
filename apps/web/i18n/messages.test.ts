import { expect, it } from 'vitest'
import { languages } from '@winelkar/validation'
import { messages } from './messages'

it.each(languages)('has all interface labels for %s', (locale) => {
  expect(Object.keys(messages[locale]).sort()).toEqual(Object.keys(messages.en).sort())
  for (const label of Object.values(messages[locale])) expect(label.trim()).not.toBe('')
})
