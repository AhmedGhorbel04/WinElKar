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
  const [busy, setBusy] = useState(false)
  const t = useTranslations()
  if (!authConfig) return <p>{t('setup')}</p>
  const mfa = createBrowserClient(authConfig.url, authConfig.key).auth.mfa
  return (
    <div className="grid gap-4">
      {!id ? (
        <Button
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setError(false)
            try {
              const factors = await mfa.listFactors()
              if (factors.error) return setError(true)
              const verified = factors.data.totp.find((f) => f.status === 'verified')
              if (verified) return setId(verified.id)

              // A reload loses the QR code but Supabase reserves the pending factor's name.
              for (const f of factors.data.all) {
                if (f.factor_type !== 'totp' || f.status !== 'unverified') continue
                const removal = await mfa.unenroll({ factorId: f.id })
                if (removal.error) return setError(true)
              }
              const { data, error } = await mfa.enroll({ factorType: 'totp' })
              if (error) return setError(true)
              setId(data.id)
              // Supabase supplies raw SVG with trailing whitespace in a data URL.
              const image = data.totp.qr_code
              const svg = image.slice(image.indexOf(',') + 1)
              setQr('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))
            } finally {
              setBusy(false)
            }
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
          {qr && (
            <>
              <p>{t('scan')}</p>
              <Image unoptimized width={240} height={240} alt={t('scan')} src={qr} />
            </>
          )}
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
