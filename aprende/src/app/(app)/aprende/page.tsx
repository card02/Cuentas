import { ArrowRight, Flame, PartyPopper, Repeat, Target } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { TopicCard } from '@/components/learn/topic-card'
import { WeekActivity } from '@/components/learn/week-activity'
import { TopicIcon } from '@/components/topic-icon'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ProgressRing } from '@/components/ui/progress'
import { firstName, plural } from '@/lib/utils'
import { requireUser } from '@/server/auth/current'
import { getStatsFor } from '@/server/queries'
import { getCatalog, getContinueLesson } from '@/server/services/content'
import { getReviewSummary } from '@/server/services/review'

export const metadata: Metadata = { title: 'Aprender' }

export default async function LearnHome({ searchParams }: { searchParams: Promise<{ bienvenida?: string }> }) {
  const user = await requireUser()
  const [catalog, next, stats, review, params] = await Promise.all([
    getCatalog(user.id),
    getContinueLesson(user.id),
    getStatsFor(user.id, user.timezone, user.dailyGoalXp),
    getReviewSummary(user.id),
    searchParams,
  ])
  const goalPct = (stats.today.xp / stats.today.goal) * 100

  return (
    <div className="grid gap-6">
      <section className="grid gap-1">
        <h1 className="text-2xl font-black sm:text-3xl">
          {params.bienvenida ? '¡Bienvenido' : 'Hola'}, {firstName(user.displayName)} 👋
        </h1>
        <p className="text-muted-foreground">
          {params.bienvenida ? 'Elige un tema y completa tu primera lección.' : '¿Qué vas a aprender hoy?'}
        </p>
      </section>

      {next ? (
        <Link
          href={`/leccion/${next.lesson.id}`}
          className="press group relative overflow-hidden rounded-3xl p-5 text-white"
          style={{ backgroundColor: next.topic.color, ['--press-shadow' as string]: `color-mix(in oklab, ${next.topic.color} 70%, black)` }}
        >
          <div className="flex items-center gap-4">
            <TopicIcon icon={next.topic.icon} color="#ffffff" size={56} className="bg-white/20!" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold tracking-wider text-white/80 uppercase">
                {stats.lessonsCompleted ? 'Continúa' : 'Empieza aquí'} · {next.topic.title}
              </p>
              <p className="truncate text-xl font-black">{next.lesson.title}</p>
            </div>
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-gray-900 transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="size-6" style={{ color: next.topic.color }} strokeWidth={3} />
            </span>
          </div>
        </Link>
      ) : (
        <Card className="flex items-center gap-4 p-5">
          <PartyPopper className="size-10 text-xp" />
          <div>
            <p className="text-lg font-black">¡Completaste todas las lecciones!</p>
            <p className="text-muted-foreground">Repasa cualquier tema para reforzar lo aprendido.</p>
          </div>
        </Card>
      )}

      {review.due > 0 && (
        <Link href="/repaso" className="press group flex items-center gap-4 rounded-3xl border-2 border-primary/30 bg-accent p-4" data-testid="home-review">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
            <Repeat className="size-6" strokeWidth={2.6} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">Tienes {plural(review.due, 'ejercicio', 'ejercicios')} para repasar</span>
            <span className="block text-sm text-muted-foreground">Unos minutos de repaso fijan lo aprendido.</span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" strokeWidth={3} />
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center gap-4">
            <ProgressRing value={goalPct} size={72} label={`Meta diaria: ${stats.today.xp} de ${stats.today.goal} XP`}>
              <Target className="size-6 text-xp" />
            </ProgressRing>
            <div>
              <p className="text-sm font-bold text-muted-foreground uppercase">Meta diaria</p>
              <p className="text-2xl font-black tabular-nums">
                {stats.today.xp}
                <span className="text-base text-muted-foreground">/{stats.today.goal} XP</span>
              </p>
              <p className="text-sm font-semibold text-muted-foreground">
                {stats.today.reached ? '¡Meta cumplida! 🎉' : `Te faltan ${stats.today.goal - stats.today.xp} XP`}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4">
            <div className="grid size-[72px] shrink-0 place-items-center rounded-full bg-streak/15">
              <Flame className={stats.streak.activeToday ? 'size-9 fill-streak text-streak' : 'size-9 text-muted-foreground'} />
            </div>
            <div>
              <p className="text-sm font-bold text-muted-foreground uppercase">Racha</p>
              <p className="text-2xl font-black">{plural(stats.streak.current, 'día', 'días')}</p>
              <p className="text-sm font-semibold text-muted-foreground">
                {stats.streak.activeToday
                  ? '¡Ya practicaste hoy!'
                  : stats.streak.current
                    ? 'Haz una lección hoy para no perderla'
                    : 'Completa una lección para empezar'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="grid gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold">Tu semana</h2>
            <Button asChild variant="link" size="sm" className="h-auto p-0">
              <Link href="/perfil">Ver progreso</Link>
            </Button>
          </div>
          <WeekActivity days={stats.week} goal={stats.today.goal} />
        </CardContent>
      </Card>

      {catalog.map((area) => (
        <section key={area.slug} className="grid gap-3">
          <div>
            <h2 className="text-xl font-black">{area.title}</h2>
            <p className="text-sm text-muted-foreground">{area.description}</p>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {area.topics.map((t) => (
              <TopicCard key={t.slug} topic={t} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
