import { ArrowRight, Check, ChevronRight, Database, Medal, Repeat, Sparkles, SquareTerminal } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { LAB_CHALLENGES, LAB_LEVELS } from '@content/lab/challenges'
import { TIENDA_TABLES } from '@content/lab/tienda'
import { AchievementBadge } from '@/components/achievements'
import { SchemaView } from '@/components/lab/schema-view'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { plural } from '@/lib/utils'
import { requireUser } from '@/server/auth/current'
import { listAchievements } from '@/server/services/achievements'
import { getLabProgress } from '@/server/services/lab'
import { getReviewSummary } from '@/server/services/review'

export const metadata: Metadata = { title: 'Practicar' }

export default async function PracticePage() {
  const user = await requireUser()
  const [review, lab, achievements] = await Promise.all([
    getReviewSummary(user.id),
    getLabProgress(user.id),
    listAchievements(user),
  ])
  const unlocked = achievements
    .filter((a) => a.unlockedAt)
    .sort((a, b) => b.unlockedAt!.localeCompare(a.unlockedAt!))

  return (
    <div className="grid gap-6">
      <section className="grid gap-1">
        <h1 className="text-2xl font-black sm:text-3xl">Practicar</h1>
        <p className="text-muted-foreground">Refuerza lo aprendido y escribe SQL de verdad.</p>
      </section>

      <ReviewCard {...review} />

      <section id="laboratorio" className="grid scroll-mt-24 gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#2b7de9]/15 text-[#2b7de9]">
            <SquareTerminal className="size-7" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-black">Laboratorio SQL</h2>
            <p className="text-sm text-muted-foreground">
              Consultas reales sobre la base de una tienda. Corre en tu navegador: no puedes romper nada.
            </p>
          </div>
        </div>

        <Card>
          <CardContent className="grid gap-3">
            <div className="flex items-center justify-between text-sm font-extrabold">
              <span>Retos resueltos</span>
              <span className="text-muted-foreground tabular-nums">
                {lab.solvedCount}/{lab.total}
              </span>
            </div>
            <Progress value={(lab.solvedCount / lab.total) * 100} color="#2b7de9" label="Retos resueltos" />
            <div className="grid gap-2 sm:grid-cols-2">
              <Button asChild variant="outline">
                <Link href="/laboratorio/libre">
                  <SquareTerminal /> Consulta libre
                </Link>
              </Button>
              <details className="group sm:contents">
                <summary className="press flex h-12 cursor-pointer list-none items-center justify-center gap-2 rounded-2xl border-2 bg-card font-extrabold hover:bg-muted sm:hidden [&::-webkit-details-marker]:hidden">
                  <Database className="size-5" /> Ver las tablas
                </summary>
                <div className="mt-3 sm:hidden">
                  <SchemaView tables={TIENDA_TABLES} />
                </div>
              </details>
            </div>
            <details className="hidden sm:block">
              <summary className="cursor-pointer text-sm font-extrabold text-primary">Ver las tablas de la tienda</summary>
              <div className="mt-3">
                <SchemaView tables={TIENDA_TABLES} />
              </div>
            </details>
          </CardContent>
        </Card>

        {LAB_LEVELS.map(({ level, title, description }) => {
          const items = LAB_CHALLENGES.map((c, i) => ({ c, n: i + 1 })).filter(({ c }) => c.level === level)
          const done = items.filter(({ c }) => lab.solved[c.id]).length
          return (
            <section key={level} className="grid gap-2" aria-labelledby={`nivel-${level}`}>
              <div className="flex items-end justify-between gap-2 px-1">
                <div>
                  <h3 id={`nivel-${level}`} className="font-black">
                    {title}
                  </h3>
                  <p className="text-xs text-muted-foreground">{description}</p>
                </div>
                <span className="shrink-0 text-sm font-bold text-muted-foreground tabular-nums">
                  {done}/{items.length}
                </span>
              </div>
              <ul className="grid gap-2 lg:grid-cols-2">
                {items.map(({ c, n }) => {
                  const solved = !!lab.solved[c.id]
                  return (
                    <li key={c.id}>
                      <Link
                        href={`/laboratorio/${c.id}`}
                        className="press group flex items-center gap-3 rounded-2xl border-2 bg-card p-3 hover:bg-muted/50"
                        data-testid="lab-challenge"
                      >
                        <span
                          className={
                            solved
                              ? 'grid size-10 shrink-0 place-items-center rounded-xl bg-success text-success-foreground'
                              : 'grid size-10 shrink-0 place-items-center rounded-xl bg-muted font-black text-muted-foreground tabular-nums'
                          }
                        >
                          {solved ? <Check className="size-5" strokeWidth={3.5} aria-label="Resuelto" /> : n}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-extrabold">{c.title}</span>
                          <span className="block truncate text-xs text-muted-foreground">{c.concepts.join(' · ')}</span>
                        </span>
                        <span className="shrink-0 text-xs font-black text-xp">+{c.xp} XP</span>
                        <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </section>

      <Card>
        <CardContent className="grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-extrabold">
              <Medal className="size-5 text-xp" /> Logros
            </h2>
            <span className="text-sm font-bold text-muted-foreground tabular-nums">
              {unlocked.length}/{achievements.length}
            </span>
          </div>
          {unlocked.length ? (
            <ul className="flex flex-wrap gap-3">
              {unlocked.slice(0, 5).map((a) => (
                <li key={a.id} className="flex w-20 flex-col items-center gap-1 text-center" title={a.description}>
                  <AchievementBadge a={a} size={52} />
                  <span className="text-xs leading-tight font-bold">{a.title}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Completa lecciones, repasos y retos para desbloquear insignias.</p>
          )}
          <Button asChild variant="link" size="sm" className="h-auto justify-self-start p-0">
            <Link href="/perfil#logros">Ver todos los logros</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function ReviewCard({ total, due, mistakes }: { total: number; due: number; mistakes: number }) {
  if (total === 0) {
    return (
      <Card>
        <CardContent className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-muted text-muted-foreground">
            <Repeat className="size-7" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold">Repaso inteligente</p>
            <p className="text-sm text-muted-foreground">
              Completa una lección y aquí volverán sus ejercicios justo cuando estés por olvidarlos.
            </p>
          </div>
          <Button asChild size="icon" variant="outline" aria-label="Ir a las lecciones">
            <Link href="/aprende">
              <ArrowRight />
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }
  if (due === 0) {
    return (
      <Card>
        <CardContent className="grid gap-4 sm:flex sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-success/15 text-success-strong">
              <Sparkles className="size-7" />
            </span>
            <div className="min-w-0">
              <p className="font-extrabold">¡Estás al día con el repaso!</p>
              <p className="text-sm text-muted-foreground">
                Llevas {plural(total, 'ejercicio', 'ejercicios')} en tu memoria. Vuelve mañana o practica ahora.
              </p>
            </div>
          </div>
          <Button asChild variant="outline">
            <Link href="/repaso?extra=1">Práctica extra</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }
  return (
    <Link
      href="/repaso"
      className="press group relative overflow-hidden rounded-3xl bg-primary p-5 text-primary-foreground [--press-shadow:var(--primary-shadow)]"
      data-testid="review-cta"
    >
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/20">
          <Repeat className="size-8" strokeWidth={2.6} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold tracking-wider text-white/80 uppercase">Repaso de hoy</p>
          <p className="text-xl font-black">{plural(due, 'ejercicio pendiente', 'ejercicios pendientes')}</p>
          {mistakes > 0 && (
            <p className="text-sm font-semibold text-white/85">
              Incluye {mistakes === 1 ? '1 que fallaste' : `${mistakes} que fallaste`}
            </p>
          )}
        </div>
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-primary transition-transform group-hover:translate-x-0.5">
          <ArrowRight className="size-6" strokeWidth={3} />
        </span>
      </div>
    </Link>
  )
}
