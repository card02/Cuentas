import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LessonList, NewLessonForm } from '@/components/admin/lesson-list'
import { TopicForm } from '@/components/admin/topic-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getTopicAdmin, listAreas } from '@/server/services/admin'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const data = await getTopicAdmin(slug)
  return { title: data?.topic.title ?? 'Tema' }
}

export default async function AdminTopicPage({ params }: Props) {
  const { slug } = await params
  const [data, areas] = await Promise.all([getTopicAdmin(slug), listAreas()])
  if (!data) notFound()
  const { topic, lessons, inCode } = data

  return (
    <div className="grid gap-6">
      <div>
        <Link href="/admin" className="text-sm font-bold text-primary hover:underline">
          ← Temas
        </Link>
        <h1 className="mt-1 text-3xl font-black">{topic.title}</h1>
        <p className="mt-1 text-muted-foreground">
          {inCode ? 'Tema incluido en la app.' : 'Tema creado en el editor.'}{' '}
          <Link href={`/aprende/${topic.slug}`} className="font-bold text-primary hover:underline">
            Ver como alumno
          </Link>
        </p>
      </div>

      <section className="grid gap-3">
        <h2 className="text-xl font-black">Lecciones</h2>
        <p className="text-sm text-muted-foreground">
          Se desbloquean en este orden. Los borradores no los ve nadie más que tú, aquí en el editor.
        </p>
        <LessonList lessons={lessons} />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Nueva lección</CardTitle>
          <CardDescription>Nace como borrador: agrégale pasos y publícala cuando esté lista.</CardDescription>
        </CardHeader>
        <CardContent>
          <NewLessonForm topicSlug={topic.slug} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Datos del tema</CardTitle>
        </CardHeader>
        <CardContent>
          <TopicForm
            areas={areas}
            topic={{
              slug: topic.slug,
              areaSlug: topic.areaSlug,
              title: topic.title,
              tagline: topic.tagline,
              description: topic.description,
              icon: topic.icon,
              color: topic.color,
              published: topic.published,
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
