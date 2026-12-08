'use client'

import { Check, Lock, Star } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

type PathLesson = {
  id: string
  title: string
  summary: string
  minutes: number
  xp: number
  exercises: number
  status: 'completed' | 'current' | 'locked'
  bestAccuracy: number | null
}

const OFFSETS = [0, 1, 1.6, 1, 0, -1, -1.6, -1]

/** Camino de lecciones en zigzag: completadas, la actual (resaltada) y bloqueadas. */
export function LessonPath({ lessons, color }: { lessons: PathLesson[]; color: string }) {
  return (
    <ol className="grid gap-7 overflow-x-clip py-4">
      {lessons.map((l, i) => {
        const offset = OFFSETS[i % OFFSETS.length] ?? 0
        const node = (
          <span
            className={cn(
              'relative grid size-[76px] place-items-center rounded-full text-white transition-transform active:translate-y-1',
              l.status === 'locked' && 'bg-muted text-muted-foreground',
            )}
            style={
              l.status === 'locked'
                ? { boxShadow: '0 6px 0 0 var(--neutral-shadow)' }
                : { backgroundColor: color, boxShadow: `0 6px 0 0 color-mix(in oklab, ${color} 65%, black)` }
            }
          >
            {l.status === 'completed' ? (
              <Check className="size-9" strokeWidth={3.5} />
            ) : l.status === 'locked' ? (
              <Lock className="size-8" strokeWidth={2.6} />
            ) : (
              <Star className="size-9 fill-current" />
            )}
            {l.status === 'current' && (
              <span
                className="absolute -inset-2.5 animate-pulse rounded-full border-4"
                style={{ borderColor: `color-mix(in oklab, ${color} 45%, transparent)` }}
                aria-hidden
              />
            )}
          </span>
        )

        return (
          <li
            key={l.id}
            className="flex w-48 flex-col items-center justify-self-center sm:w-56"
            // El zigzag se escala con el ancho de pantalla para no desbordar en celulares pequeños.
            style={{ transform: `translateX(calc(${offset} * clamp(24px, 9vw, 44px)))` }}
          >
            {l.status === 'current' && (
              <span
                className="mb-3 animate-float rounded-xl border-2 bg-card px-3 py-1.5 text-sm font-black tracking-wide uppercase"
                style={{ color }}
              >
                {i === 0 ? 'Empieza' : 'Sigue aquí'}
              </span>
            )}
            {l.status === 'locked' ? (
              <button
                type="button"
                onClick={() => toast('Lección bloqueada', { description: 'Termina la lección anterior para desbloquearla.' })}
                aria-label={`${l.title} (bloqueada)`}
              >
                {node}
              </button>
            ) : (
              <Link href={`/leccion/${l.id}`} aria-label={`${l.status === 'completed' ? 'Repasar' : 'Empezar'}: ${l.title}`}>
                {node}
              </Link>
            )}
            <div className="mt-4 w-full text-center">
              <p className={cn('leading-tight font-extrabold', l.status === 'locked' && 'text-muted-foreground')}>{l.title}</p>
              <p className="mt-1 text-xs font-bold text-muted-foreground">
                {l.status === 'completed'
                  ? `Completada · mejor precisión ${l.bestAccuracy ?? 0}%`
                  : `${l.minutes} min · ${l.exercises} ejercicios · ${l.xp}+ XP`}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
