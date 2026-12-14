import { notFound } from 'next/navigation'
import { Brand } from '@/components/brand'
import { Language } from '@/components/language'
import { Explorer } from '@/transit/explorer'
import { demo } from '@/transit/demo'
import { previewEnabled } from '@/lib/preview'
export default function Demo() {
  if (!previewEnabled()) notFound()
  return <Explorer initial={demo} brand={<Brand />} language={<Language />} />
}
