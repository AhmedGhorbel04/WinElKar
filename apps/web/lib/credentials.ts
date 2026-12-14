import { z } from 'zod'
export const displayName = z.string().trim().min(1).max(80)
export const email = z.email().max(254)
export const password = z.string().min(10).max(128)
export const modes = ['login', 'register', 'forgot', 'reset'] as const
export type Mode = (typeof modes)[number]
export const credentials = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('login'), email, password: z.string().min(1).max(128) }),
  z.object({ mode: z.literal('register'), email, password, name: displayName }),
  z.object({ mode: z.literal('forgot'), email }),
  z.object({ mode: z.literal('reset'), password }),
])
