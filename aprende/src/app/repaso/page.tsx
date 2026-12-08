import { ArrowLeft, Sparkles } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { LessonPlayer } from '@/components/player/lesson-player'
import { Button } from '@/components/ui/button'
import { requireUser } from '@/server/auth/current'
import { getReviewSession, getReviewSummary } from '@/server/services/review'

export const metadata: Metadata = { title: 'Repaso' }

type Props = { searchParams: Promise<{ extra?: string; r?: string }> }

export default async function ReviewPage({ searchParams }: Props) {
  const user = await requireUser()
  const { extra, r } = await searchParams
  const session = await getReviewSession(user.id, { extra: extra === '1' })
  const summary = session.steps.length ? null : await getReviewSummary(user.id)

  return (
    <LessonPlayer
      // Clave estable: sobrevive al refresco tras guardar. "Otra ronda" cambia `r` y empieza de cero.
      key={r ?? (extra === '1' ? 'extra' : 'due')}
      kind="review"
      color="var(--primary)"
      submitUrl="/api/review/complete"
      exitHref="/practicar"
      steps={session.steps.map((s) => ({
        id: s.id,
        data: s.data,
        context: { label: `${s.topic.title} · ${s.lesson.title}`, color: s.topic.color },
      }))}
      empty={<NothingToReview hasHistory={!!summary?.total} />}
    />
  )
}

function NothingToReview({ hasHistory }: { hasHistory: boolean }) {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-md content-center justify-items-center gap-5 px-6 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-success/15 text-success-strong">
        <Sparkles className="size-10" />
      </span>
      <div className="grid gap-1">
        <h1 className="text-2xl font-black">{hasHistory ? '¡Estás al día!' : 'Aún no hay nada que repasar'}</h1>
        <p className="text-muted-foreground">
          {hasHistory
            ? 'No tienes ejercicios pendientes. Puedes practicar de todos modos con los que hace más tiempo no ves.'
            : 'Completa una lección y sus ejercicios volverán aquí justo cuando estés por olvidarlos.'}
        </p>
      </div>
      <div className="grid w-full gap-3">
        {hasHistory ? (
          <Button asChild size="lg">
            <Link href="/repaso?extra=1">Práctica extra</Link>
          </Button>
        ) : (
          <Button asChild size="lg">
            <Link href="/aprende">Ir a las lecciones</Link>
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link href="/practicar">
            <ArrowLeft /> Volver
          </Link>
        </Button>
      </div>
    </main>
  )
}
