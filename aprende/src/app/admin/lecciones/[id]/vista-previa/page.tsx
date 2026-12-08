import { notFound } from 'next/navigation'
import { PreviewPlayer } from '@/components/admin/preview-player'
import { getLessonAdmin } from '@/server/services/admin'

export const metadata = { title: 'Vista previa' }

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params
  const id = decodeURIComponent(raw)
  const data = await getLessonAdmin(id)
  if (!data) notFound()
  const back = `/admin/lecciones/${encodeURIComponent(id)}`
  return <PreviewPlayer steps={data.steps} color={data.topic.color} back={back} />
}
