'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslations } from 'next-intl'
import { authenticate, google } from '@/app/auth/actions'
import type { Mode } from '@/lib/credentials'
import { Button } from '@/components/ui/button'
import { FieldGroup, Field, FieldLabel, FieldDescription } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'

export function AuthForm({
  initial = 'login',
  googleEnabled = false,
}: {
  initial?: Mode
  googleEnabled?: boolean
}) {
  const [mode, setMode] = useState<Mode>(initial)
  const [status, setStatus] = useState<string>()
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<{ name: string; email: string; password: string }>({ shouldUnregister: true })
  const t = useTranslations()
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <form
        onSubmit={handleSubmit(async (values) => {
          setStatus(undefined)
          setStatus(await authenticate({ ...values, mode }))
        })}
      >
        <FieldGroup className="gap-4">
          {mode === 'register' && (
            <Field>
              <FieldLabel htmlFor="name">{t('name')}</FieldLabel>
              <Input
                id="name"
                className="min-h-12"
                required
                autoComplete="nickname"
                maxLength={80}
                {...register('name')}
              />
            </Field>
          )}
          {mode !== 'reset' && (
            <Field>
              <FieldLabel htmlFor="email">{t('email')}</FieldLabel>
              <Input
                id="email"
                type="email"
                dir="ltr"
                className="min-h-12"
                required
                autoComplete="email"
                {...register('email')}
              />
            </Field>
          )}
          {mode !== 'forgot' && (
            <Field>
              <FieldLabel htmlFor="password">{t('password')}</FieldLabel>
              <Input
                id="password"
                className="min-h-12"
                type="password"
                required
                minLength={mode === 'login' ? 1 : 10}
                maxLength={128}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                {...register('password')}
              />
              {mode !== 'login' && <FieldDescription>{t('rule')}</FieldDescription>}
            </Field>
          )}
          {status && (
            <Alert>
              <AlertDescription>{t(status)}</AlertDescription>
            </Alert>
          )}
          <Button type="submit" className="min-h-12" disabled={isSubmitting}>
            {t(mode === 'forgot' ? 'send' : mode)}
          </Button>
        </FieldGroup>
      </form>
      {googleEnabled && mode === 'login' && (
        <form action={google}>
          <Button className="min-h-12 w-full" type="submit" variant="outline">
            {t('google')}
          </Button>
        </form>
      )}
      {mode !== 'reset' && (
        <div className="flex flex-wrap justify-between">
          {(['login', 'register', 'forgot'] as const)
            .filter((m) => m !== mode)
            .map((m) => (
              <Button
                key={m}
                type="button"
                variant="link"
                className="min-h-11"
                onClick={() => {
                  reset()
                  setStatus(undefined)
                  setMode(m)
                }}
              >
                {t(m)}
              </Button>
            ))}
        </div>
      )}
    </div>
  )
}
