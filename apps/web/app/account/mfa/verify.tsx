'use client'
import { createBrowserClient } from '@supabase/ssr'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { authConfig } from '@/lib/settings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
export function Mfa({ factor }: { factor?: string }) {
  const [id, setId] = useState(factor)
  const router = useRouter()
  const [qr, setQr] = useState('')
  const [error, setError] = useState(false)
  const t = useTranslations()
  if (!authConfig) return <p>{t('setup')}</p>
  const mfa = createBrowserClient(authConfig.url, authConfig.key).auth.mfa
  return (
    <div className="grid gap-4">
      {!id ? (
        <Button
          onClick={async () => {
            const { data, error } = await mfa.enroll({ factorType: 'totp' })
            if (error) return setError(true)
            setId(data.id)
            setQr(data.totp.qr_code)
          }}
        >
          {t('enroll')}
        </Button>
      ) : (
        <form
          className="grid gap-4"
          action={async (form) => {
            const { error } = await mfa.challengeAndVerify({
              factorId: id,
              code: String(form.get('code')),
            })
            if (error) return setError(true)
            router.replace('/admin')
            router.refresh()
          }}
        >
          {qr && <Image unoptimized width={240} height={240} alt={t('scan')} src={qr} />}
          <label>
            {t('code')}
            <Input
              required
              name="code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              autoComplete="one-time-code"
            />
          </label>
          <Button type="submit">{t('verify')}</Button>
        </form>
      )}
      {error && <p role="alert">{t('failed')}</p>}
    </div>
  )
}
