import { Language } from '@/components/language'
import { Explorer } from '@/transit/explorer'
import { getNetwork } from '@/transit/load'
import { empty } from '@/transit/network'
import { requireAccount } from '@/lib/session'
import { Brand } from '@/components/brand'
export default async function MapPage() {
  const { db } = await requireAccount()
  const [network, saved] = await Promise.all([
    getNetwork(db).catch(() => null),
    db.from('favorites').select('stop_id,route_id'),
  ])
  return (
    <Explorer
      initial={network ?? empty}
      failure={!network || !!saved.error}
      savedIds={saved.data?.flatMap((f) => f.route_id ?? f.stop_id ?? []) ?? []}
      brand={<Brand />}
      language={<Language />}
    />
  )
}
