import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { LessonPlayer } from '@/components/player/lesson-player'
import type { StepData } from '@/lib/steps'
import { requireUser } from '@/server/auth/current'
import { HttpError } from '@/server/errors'
import { getLessonForPlay } from '@/server/services/content'

type Props = { params: Promise<{ id: string }> }

export const metadata: Metadata = { title: 'Lección' }

export default async function LessonPage({ params }: Props) {
  const { id } = await params
  const lessonId = decodeURIComponent(id)
  const user = await requireUser()
  let data: Awaited<ReturnType<typeof getLessonForPlay>>
  try {
    data = await getLessonForPlay(lessonId, user.id)
  } catch (err) {
    if (err instanceof HttpError && err.status === 403) redirect(`/aprende/${lessonId.split('.')[0]}`)
    throw err
  }
  if (!data) notFound()

  return (
    <LessonPlayer
      lesson={{ id: data.lesson.id, title: data.lesson.title }}
      topic={{ slug: data.topic.slug, title: data.topic.title, color: data.topic.color }}
      steps={data.steps.map((s) => ({ id: s.id, data: s.data as StepData }))}
    />
  )
}
