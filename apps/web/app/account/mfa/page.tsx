import { redirect } from 'next/navigation'
import { requireAccount } from '@/lib/session'
import { Mfa } from './verify'
export default async function Verification() {
  const { db, profile } = await requireAccount()
  if (profile.role !== 'ADMIN' || !(await db.rpc('staff_verified')).data) redirect('/account')
  const { data } = await db.auth.mfa.listFactors()
  return (
    <main className="mx-auto max-w-md p-6">
      <Mfa factor={data?.totp.find((f) => f.status === 'verified')?.id} />
    </main>
  )
}
