import { z } from 'zod'
export const languages = ['ar', 'fr', 'en'] as const
export const language = z.enum(languages)
export type Language = z.infer<typeof language>
export function preferredLanguage(saved?: string, accept = '') {
  const choice = language.safeParse(saved)
  if (choice.success) return choice.data
  const preferences = accept
    .split(',')
    .map((item) => {
      const [tag, weight] = item.trim().toLowerCase().split(';')
      return {
        tag: tag?.split('-')[0],
        weight: weight === undefined ? 1 : Number(weight.trim().replace(/^q=/, '')),
      }
    })
    .filter(({ weight }) => weight > 0 && weight <= 1)
    .sort((a, b) => b.weight - a.weight)
  for (const preference of preferences) {
    const value = language.safeParse(preference.tag)
    if (value.success) return value.data
  }
  return 'ar'
}
