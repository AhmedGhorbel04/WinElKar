import { requireAccount } from '@/lib/session'
import { AuthForm } from '@/components/auth-form'
export default async function Reset() {
  await requireAccount()
  return (
    <main className="mx-auto max-w-lg px-6 py-14">
      <AuthForm initial="reset" />
    </main>
  )
}
