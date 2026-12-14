import { Skeleton } from '@/components/ui/skeleton'
export default function Loading() {
  return (
    <main aria-busy="true" className="mx-auto grid max-w-xl gap-5 p-8">
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-64 w-full" />
    </main>
  )
}
