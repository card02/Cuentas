'use client'

import Link from 'next/link'
import { LessonPlayer } from '@/components/player/lesson-player'
import type { StepData } from '@/lib/steps'

/** La lección tal como la verá un alumno, sin guardar progreso. */
export function PreviewPlayer({ steps, color, back }: { steps: { id: string; data: StepData }[]; color: string; back: string }) {
  return (
    <div>
      <p className="pt-safe bg-foreground py-1 text-center text-xs font-black text-background">Vista previa · no se guarda progreso</p>
      <LessonPlayer
        kind="lesson"
        color={color}
        exitHref={back}
        steps={steps}
        empty={
          <div className="grid min-h-dvh place-items-center p-6 text-center">
            <div className="grid gap-3">
              <p className="text-xl font-black">Esta lección todavía no tiene pasos.</p>
              <Link href={back} className="font-bold text-primary hover:underline">
                Volver al editor
              </Link>
            </div>
          </div>
        }
        local={{
          title: 'Fin de la vista previa',
          note: 'Así la verán los alumnos. No se guardó ningún progreso.',
          backHref: back,
          backLabel: 'Volver al editor',
        }}
      />
    </div>
  )
}
