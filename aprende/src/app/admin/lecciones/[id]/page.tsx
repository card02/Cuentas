import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LessonMetaForm, LessonActions } from '@/components/admin/lesson-meta'
import { StepsEditor } from '@/components/admin/steps-editor'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getLessonAdmin, listMedia } from '@/server/services/admin'
import { topics as codeTopics } from '@content/index'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const data = await getLessonAdmin(decodeURIComponent(id))
  return { title: data?.lesson.title ?? 'Lección' }
}

/** Ilustraciones incluidas en la app (las que usa el contenido). */
function builtInIllustrations() {
  const srcs = new Set<string>()
  for (const t of codeTopics)
    for (const l of t.lessons)
      for (const s of l.steps) if ('image' in s && s.image) srcs.add(s.image.src)
  return [...srcs].sort().map((src) => ({ src, label: src.replace('/ilustraciones/', '') }))
}

export default async function AdminLessonPage({ params }: Props) {
  const { id: raw } = await params
  const id = decodeURIComponent(raw)
  const [data, uploaded] = await Promise.all([getLessonAdmin(id), listMedia()])
  if (!data) notFound()
  const { lesson, topic, steps, inCode } = data
  const images = [
    ...uploaded.map((m) => ({ src: m.src, label: `Subida: ${m.name}` })),
    ...builtInIllustrations(),
  ]

  return (
    <div className="grid gap-6">
      <div>
        <Link href={`/admin/temas/${topic.slug}`} className="text-sm font-bold text-primary hover:underline">
          ← {topic.title}
        </Link>
        <h1 className="mt-1 text-3xl font-black">{lesson.title}</h1>
        <p className="mt-1 font-mono text-xs text-muted-foreground">{lesson.id}</p>
      </div>

      <LessonActions
        lesson={{ id: lesson.id, published: lesson.published, source: lesson.source }}
        inCode={inCode}
        topicSlug={topic.slug}
      />

      <section className="grid gap-3">
        <h2 className="text-xl font-black">Pasos</h2>
        <StepsEditor
          lessonId={lesson.id}
          initialSteps={steps}
          version={lesson.updatedAt.toISOString()}
          images={images}
          color={topic.color}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Datos de la lección</CardTitle>
        </CardHeader>
        <CardContent>
          <LessonMetaForm lesson={{ id: lesson.id, title: lesson.title, summary: lesson.summary, xp: lesson.xp, minutes: lesson.minutes }} />
        </CardContent>
      </Card>
    </div>
  )
}
