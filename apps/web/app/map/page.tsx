import { Language } from '@/components/language'
import { Explorer } from '@/transit/explorer'
import { getNetwork } from '@/transit/load'
import { empty } from '@/transit/network'
import { requireAccount } from '@/lib/session'
import { Brand } from '@/components/brand'
export default async function MapPage() {
  const { db } = await requireAccount()
  const network = await getNetwork(db).catch(() => null)
  return (
    <Explorer
      initial={network ?? empty}
      failure={!network}
      brand={<Brand />}
      language={<Language />}
    />
  )
}
