import { ArrowRight, Flame, Sparkles, Trophy } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Logo } from '@/components/logo'
import { TopicIcon } from '@/components/topic-icon'
import { Button } from '@/components/ui/button'
import { getCurrentUser } from '@/server/auth/current'
import { topics } from '@content/index'

export default async function LandingPage() {
  if (await getCurrentUser()) redirect('/aprende')
  const lessons = topics.reduce((n, t) => n + t.lessons.length, 0)

  return (
    <main className="pt-safe pb-safe mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5">
      <header className="flex items-center justify-between py-5">
        <Logo />
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">Iniciar sesión</Link>
        </Button>
      </header>

      <section className="grid flex-1 items-center gap-10 py-6 md:grid-cols-2 md:py-16">
        <div className="grid gap-6 text-center md:text-left">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-bold text-accent-foreground md:mx-0">
            <Sparkles className="size-4" /> Datos e inteligencia artificial
          </p>
          <h1 className="text-4xl leading-tight font-black tracking-tight text-balance sm:text-5xl">
            Aprende en minutos al día, <span className="text-primary">practicando</span>.
          </h1>
          <p className="text-lg text-pretty text-muted-foreground">
            Lecciones cortas con conceptos claros, diagramas y ejercicios interactivos de Power BI, SQL, ETL, modelado
            dimensional, tableros, Claude, Claude Code y MCP, más un laboratorio para escribir SQL de verdad. Gana XP, mantén tu
            racha y repasa justo a tiempo.
          </p>
          <div className="grid gap-3 sm:flex sm:justify-center md:justify-start">
            <Button asChild size="lg">
              <Link href="/registro">
                Empezar gratis <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/login">Ya tengo cuenta</Link>
            </Button>
          </div>
          <div className="flex justify-center gap-6 text-sm font-bold text-muted-foreground md:justify-start">
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="size-4 text-xp" /> {lessons} lecciones
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="size-4 text-streak" /> Rachas diarias
            </span>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-2">
          {topics.map((t, i) => (
            <li
              key={t.slug}
              className="flex animate-pop items-center gap-3 rounded-2xl border-2 bg-card p-3"
              style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'backwards' }}
            >
              <TopicIcon icon={t.icon} color={t.color} size={40} />
              <span className="text-sm leading-tight font-extrabold">{t.title}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
