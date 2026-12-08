import { ArrowLeft, ArrowRight, SquareTerminal, Trophy } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LessonPath } from '@/components/learn/lesson-path'
import { DownloadTopic } from '@/components/offline/download-topic'
import { TopicIcon } from '@/components/topic-icon'
import { Progress } from '@/components/ui/progress'
import { requireUser } from '@/server/auth/current'
import { getTopicPath } from '@/server/services/content'

type Props = { params: Promise<{ topic: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params
  const user = await requireUser()
  const path = await getTopicPath(topic, user.id)
  return { title: path?.topic.title ?? 'Tema' }
}

export default async function TopicPage({ params }: Props) {
  const { topic: slug } = await params
  const user = await requireUser()
  const path = await getTopicPath(slug, user.id)
  if (!path) notFound()
  const { topic, lessons } = path
  const done = lessons.filter((l) => l.status === 'completed').length
  const pct = lessons.length ? (done / lessons.length) * 100 : 0

  return (
    <div className="grid gap-4">
      <Link href="/aprende" className="inline-flex w-fit items-center gap-1.5 rounded-xl py-1 pr-2 font-bold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-5" /> Temas
      </Link>

      <header className="relative overflow-hidden rounded-3xl p-5 text-white" style={{ backgroundColor: topic.color }}>
        <div className="flex items-start gap-4">
          <TopicIcon icon={topic.icon} color="#ffffff" size={60} className="bg-white/20!" />
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight font-black">{topic.title}</h1>
            <p className="font-semibold text-white/85">{topic.tagline}</p>
          </div>
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-white/90">{topic.description}</p>
        <div className="mt-4 flex items-center gap-3">
          <Progress value={pct} className="h-3 bg-white/25 [&>div]:bg-white!" label={`Avance en ${topic.title}`} />
          <span className="shrink-0 text-sm font-black">
            {done}/{lessons.length}
          </span>
        </div>
      </header>

      {topic.slug === 'sql' && (
        <Link
          href="/practicar#laboratorio"
          className="press group flex items-center gap-4 rounded-3xl border-2 bg-card p-4 hover:bg-muted/50"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl" style={{ backgroundColor: `color-mix(in oklab, ${topic.color} 15%, transparent)`, color: topic.color }}>
            <SquareTerminal className="size-7" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">Laboratorio SQL</span>
            <span className="block text-sm text-muted-foreground">Escribe consultas reales sobre la base de una tienda.</span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      {lessons.length > 0 && <DownloadTopic slug={topic.slug} userId={user.id} />}

      <LessonPath lessons={lessons} color={topic.color} />

      {done === lessons.length && lessons.length > 0 && (
        <div className="mx-auto flex max-w-sm flex-col items-center gap-2 rounded-3xl border-2 bg-card p-6 text-center">
          <Trophy className="size-12 text-xp" />
          <p className="text-lg font-black">¡Tema completado!</p>
          <p className="text-muted-foreground">Puedes repasar cualquier lección para subir tu precisión y ganar más XP.</p>
        </div>
      )}
    </div>
  )
}
