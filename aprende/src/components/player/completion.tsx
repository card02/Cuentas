'use client'

import confetti from 'canvas-confetti'
import { ArrowRight, Clock, Flame, Gem, RotateCcw, Target, Trophy } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { NewAchievements } from '@/components/achievements'
import { Button } from '@/components/ui/button'
import { formatDuration, plural } from '@/lib/utils'
import type { PlayerResult } from './lesson-player'

export function Completion({
  result,
  durationSec,
  color,
  topicSlug,
  onRetry,
}: {
  result: PlayerResult
  durationSec: number
  color: string
  topicSlug?: string
  onRetry: () => void
}) {
  // "Otra ronda" lleva un identificador nuevo para que el reproductor empiece de cero.
  const [round] = useState(() => Date.now().toString(36))
  useEffect(() => {
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, disableForReducedMotion: true })
  }, [])

  const perfect = result.correct === result.total
  const lesson = result.kind === 'lesson' ? result : null
  const messages = [
    result.leveledUp && { icon: Trophy, text: `¡Subiste al nivel ${result.stats.level.level}!`, cls: 'text-xp' },
    result.streakExtended && { icon: Flame, text: `¡Racha de ${plural(result.stats.streak.current, 'día', 'días')}!`, cls: 'text-streak' },
    result.goalJustReached && { icon: Target, text: '¡Cumpliste tu meta diaria!', cls: 'text-success' },
    lesson?.topicCompleted && { icon: Trophy, text: `¡Completaste el tema ${lesson.topic.title}!`, cls: 'text-primary' },
  ].filter(Boolean) as { icon: typeof Trophy; text: string; cls: string }[]

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-7 px-6 py-10 text-center">
      <div className="grid size-32 animate-pop place-items-center rounded-full text-white" style={{ backgroundColor: color }}>
        <Trophy className="size-16" strokeWidth={2.2} />
      </div>
      <div>
        <h1 className="text-3xl font-black">
          {lesson ? (perfect ? '¡Lección perfecta!' : '¡Lección completada!') : perfect ? '¡Repaso perfecto!' : '¡Repaso completado!'}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {!lesson
            ? perfect
              ? 'Todo al primer intento: estos ejercicios volverán cada vez más espaciados.'
              : 'Lo que fallaste volverá pronto; lo que acertaste, más adelante.'
            : perfect
              ? 'Respondiste todo bien al primer intento.'
              : 'Practicar los errores es como más se aprende. ¡Sigue así!'}
        </p>
      </div>

      <div className="grid w-full grid-cols-3 gap-3">
        <Stat icon={Gem} label="XP" value={`+${result.xp}`} color="var(--xp)" />
        <Stat icon={Target} label="Precisión" value={`${result.accuracy}%`} color="var(--success)" />
        <Stat icon={Clock} label="Tiempo" value={formatDuration(durationSec)} color="var(--primary)" />
      </div>

      {messages.length > 0 && (
        <ul className="grid w-full gap-2">
          {messages.map((m) => (
            <li key={m.text} className="flex animate-pop items-center justify-center gap-2 rounded-2xl bg-card p-3 font-extrabold">
              <m.icon className={`size-6 ${m.cls}`} /> {m.text}
            </li>
          ))}
        </ul>
      )}

      <NewAchievements items={result.newAchievements} />

      <div className="grid w-full gap-3">
        {lesson ? (
          <Button asChild size="lg" className="w-full">
            <Link href={lesson.nextLesson ? `/leccion/${lesson.nextLesson.id}` : `/aprende/${topicSlug}`}>
              {lesson.nextLesson ? 'Siguiente lección' : 'Volver al tema'} <ArrowRight />
            </Link>
          </Button>
        ) : (
          <Button asChild size="lg" className="w-full">
            <Link href="/practicar">
              Seguir practicando <ArrowRight />
            </Link>
          </Button>
        )}
        <div className="grid grid-cols-2 gap-3">
          {lesson ? (
            <Button variant="outline" onClick={onRetry}>
              <RotateCcw /> Repetir
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link href={`/repaso?extra=1&r=${round}`}>
                <RotateCcw /> Otra ronda
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href="/aprende">Inicio</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}

function Stat({ icon: Icon, label, value, color }: { icon: typeof Trophy; label: string; value: string; color: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border-2" style={{ borderColor: color }}>
      <p className="py-1 text-xs font-black tracking-wider text-white uppercase" style={{ backgroundColor: color }}>
        {label}
      </p>
      <p className="flex items-center justify-center gap-1 bg-card py-3 text-xl font-black">
        <Icon className="size-5" style={{ color }} /> {value}
      </p>
    </div>
  )
}
