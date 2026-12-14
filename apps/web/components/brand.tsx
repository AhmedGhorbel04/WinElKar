import { BusFront } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
export async function Brand() {
  const t = await getTranslations()
  return (
    <div className="flex items-center gap-3 text-2xl font-extrabold tracking-tight">
      <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <BusFront aria-hidden />
      </span>
      {t('brand')}
    </div>
  )
}
