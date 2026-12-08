'use client'

import { CircleCheck, CircleX, LoaderCircle, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { api, type ApiError } from '@/lib/api-client'
import { correctAnswerText, gradeStep, isExercise, type StepData } from '@/lib/steps'
import { cn } from '@/lib/utils'
import type { CompletionResult } from '@/server/services/progress'
import type { ReviewResult } from '@/server/services/review'
import { Completion } from './completion'
import { ConceptView } from './concept-view'
import { ExerciseView } from './exercises'

export type PlayerStep = {
  id: string
  data: StepData
  /** En el repaso, de qué tema y lección viene cada ejercicio. */
  context?: { label: string; color: string }
}

export type PlayerResult = CompletionResult | ReviewResult

/**
 * Final "local": la lección termina sin pedirle nada al servidor (vista previa del editor
 * o práctica sin conexión). `save` guarda las respuestas donde haga falta (p. ej. una cola).
 */
export type LocalFinish = {
  title: string
  note: string
  backHref: string
  backLabel: string
  /** Si se da, "volver" y "salir" no navegan: llaman a esta función (página sin conexión). */
  onBack?: () => void
  save?: (payload: { answers: Record<string, unknown>; durationSec: number }) => Promise<void>
}

const PRAISE = ['¡Correcto!', '¡Excelente!', '¡Muy bien!', '¡Así se hace!', '¡Perfecto!']

const TEXTS = {
  lesson: { exit: 'Salir de la lección', confirm: '¿Salir de la lección?', lose: 'Si sales ahora perderás el avance de esta lección.' },
  review: { exit: 'Salir del repaso', confirm: '¿Salir del repaso?', lose: 'Si sales ahora no se guardará este repaso.' },
}

/** Reproductor de lecciones y de sesiones de repaso. */
export function LessonPlayer({
  kind,
  steps: initialSteps,
  color,
  submitUrl,
  exitHref,
  topicSlug,
  empty,
  local,
}: {
  kind: 'lesson' | 'review'
  steps: PlayerStep[]
  color: string
  /** A dónde se envían las respuestas al terminar (no se usa con `local`). */
  submitUrl?: string
  exitHref: string
  topicSlug?: string
  /** Qué mostrar si la sesión no trae pasos (p. ej. no hay repasos pendientes). */
  empty?: React.ReactNode
  local?: LocalFinish
}) {
  const router = useRouter()
  // La sesión queda fija al montarse: el router.refresh() posterior al guardado puede traer
  // otros pasos (o ninguno, en el repaso) y no debe alterar la pantalla de resultados.
  const [steps] = useState(initialSteps)
  const [run, setRun] = useState(0) // se incrementa al repetir la lección
  const [queue, setQueue] = useState<number[]>(() => steps.map((_, i) => i))
  const [pos, setPos] = useState(0)
  const [completed, setCompleted] = useState(0)
  const [value, setValue] = useState<unknown>(null)
  const [checked, setChecked] = useState<null | boolean>(null)
  const [attempts, setAttempts] = useState<Record<string, number>>({})
  const firstAnswers = useRef<Record<string, unknown>>({})
  const startedAt = useRef(Date.now())
  const [result, setResult] = useState<PlayerResult | null>(null)
  const [localResult, setLocalResult] = useState<{ correct: number; total: number } | null>(null)
  const [duration, setDuration] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [confirmExit, setConfirmExit] = useState(false)

  const index = queue[pos] ?? 0
  const step = steps[index] as PlayerStep | undefined
  const isRetry = step ? (attempts[step.id] ?? 0) > 0 : false
  const progress = steps.length ? (completed / steps.length) * 100 : 0

  const finish = useCallback(async () => {
    const durationSec = Math.round((Date.now() - startedAt.current) / 1000)
    setDuration(durationSec)
    setSubmitting(true)
    setSubmitError(null)
    try {
      if (local) {
        await local.save?.({ answers: firstAnswers.current, durationSec })
        let correct = 0
        let total = 0
        for (const s of steps) {
          if (!isExercise(s.data)) continue
          total++
          if (gradeStep(s.data, firstAnswers.current[s.id])) correct++
        }
        setLocalResult({ correct, total })
        return
      }
      const r = await api<PlayerResult>(submitUrl!, { body: { answers: firstAnswers.current, durationSec } })
      setResult(r)
      router.refresh()
    } catch (err) {
      setSubmitError((err as ApiError).message)
    } finally {
      setSubmitting(false)
    }
  }, [submitUrl, router, local, steps])

  const advance = useCallback(
    (requeue: boolean) => {
      const nextQueue = requeue ? [...queue, index] : queue
      if (requeue) setQueue(nextQueue)
      else setCompleted((c) => c + 1)
      setValue(null)
      setChecked(null)
      if (pos + 1 < nextQueue.length) {
        setPos(pos + 1)
        window.scrollTo({ top: 0 })
      } else {
        void finish()
      }
    },
    [queue, index, pos, finish],
  )

  const check = useCallback(
    (answer: unknown) => {
      if (!step || !isExercise(step.data) || answer === null) return
      const ok = gradeStep(step.data, answer)
      if (!(step.id in firstAnswers.current)) firstAnswers.current[step.id] = answer
      setAttempts((a) => ({ ...a, [step.id]: (a[step.id] ?? 0) + 1 }))
      setChecked(ok)
      if (!ok && typeof navigator !== 'undefined') navigator.vibrate?.(120)
    },
    [step],
  )

  function onPrimary() {
    if (submitting || !step) return
    if (step.data.kind === 'concept') return advance(false)
    if (checked === null) return check(value)
    advance(!checked)
  }

  function onExerciseChange(v: unknown) {
    setValue(v)
    // En "emparejar" se comprueba solo al terminar todas las parejas.
    if (step?.data.kind === 'match' && v !== null) check(v)
  }

  // Enter = comprobar / continuar (útil en computadora).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || result || confirmExit) return
      const target = e.target as HTMLElement
      if (target.tagName === 'BUTTON') return
      e.preventDefault()
      document.getElementById('primary-action')?.click()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [result, confirmExit])

  function restart() {
    setRun((r) => r + 1)
    setQueue(steps.map((_, i) => i))
    setPos(0)
    setCompleted(0)
    setValue(null)
    setChecked(null)
    setAttempts({})
    firstAnswers.current = {}
    startedAt.current = Date.now()
    setResult(null)
    setLocalResult(null)
    window.scrollTo({ top: 0 })
  }

  if (result) {
    return <Completion result={result} durationSec={duration} color={color} topicSlug={topicSlug} onRetry={restart} />
  }
  if (localResult && local) {
    return <LocalCompletion local={local} {...localResult} color={color} onRetry={restart} />
  }
  if (!step) return <>{empty}</>

  const exercise = isExercise(step.data) ? step.data : null
  const canCheck = exercise ? value !== null && exercise.kind !== 'match' : true
  const primaryLabel =
    step.data.kind === 'concept' ? 'Continuar' : checked === null ? 'Comprobar' : checked ? 'Continuar' : 'Entendido'

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="pt-safe sticky top-0 z-30 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-2xl items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => setConfirmExit(true)}
            className="grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted"
            aria-label={TEXTS[kind].exit}
          >
            <X className="size-7" strokeWidth={2.6} />
          </button>
          <Progress value={progress} className="h-4" color={color} label={kind === 'lesson' ? 'Avance de la lección' : 'Avance del repaso'} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-3 pb-64">
        {step.context && (
          <p className="mb-3 flex items-center gap-2 text-sm font-bold text-muted-foreground">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: step.context.color }} />
            <span className="truncate">{step.context.label}</span>
          </p>
        )}
        {isRetry && checked === null && (
          <p className="mb-4 inline-flex rounded-full bg-streak/15 px-3 py-1 text-sm font-black text-streak">
            Repaso: ¡inténtalo otra vez!
          </p>
        )}
        {step.data.kind === 'concept' ? (
          <ConceptView key={`${step.id}-${run}`} step={step.data} />
        ) : (
          <ExerciseView
            key={`${step.id}-${run}-${attempts[step.id] ?? 0}-${pos}`}
            step={step.data}
            onChange={onExerciseChange}
            locked={checked !== null}
            correct={checked}
            seed={`${step.id}-${run}-${pos}`}
          />
        )}
      </main>

      <footer
        className={cn(
          'pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 bg-background',
          checked === true && 'border-transparent bg-success-soft',
          checked === false && 'border-transparent bg-danger-soft',
        )}
      >
        <div className="mx-auto grid w-full max-w-2xl gap-4 px-4 pt-4 pb-5">
          {checked !== null && exercise && (
            <div className="flex animate-pop gap-3" role="status" aria-live="polite">
              {checked ? (
                <CircleCheck className="size-9 shrink-0 fill-success text-success-soft" />
              ) : (
                <CircleX className="size-9 shrink-0 fill-danger text-danger-soft" />
              )}
              <div className={cn('grid gap-1', checked ? 'text-success-strong' : 'text-danger-strong')}>
                <p className="text-xl font-black">{checked ? PRAISE[index % PRAISE.length] : 'Respuesta correcta:'}</p>
                {!checked && <p className="font-bold whitespace-pre-line">{correctAnswerText(exercise)}</p>}
                <p className="text-[15px] font-semibold opacity-90">{exercise.explain}</p>
              </div>
            </div>
          )}
          {submitError && (
            <p className="text-center font-bold text-danger" role="alert">
              {submitError}
            </p>
          )}
          <Button
            id="primary-action"
            size="lg"
            className="w-full"
            variant={checked === false ? 'danger' : checked === true ? 'success' : 'default'}
            disabled={(!canCheck && checked === null) || submitting}
            onClick={submitError ? () => void finish() : onPrimary}
          >
            {submitting && <LoaderCircle className="animate-spin" />}
            {submitError ? 'Reintentar' : submitting ? 'Guardando…' : primaryLabel}
          </Button>
        </div>
      </footer>

      <Dialog open={confirmExit} onOpenChange={setConfirmExit}>
        <DialogContent>
          <DialogTitle>{TEXTS[kind].confirm}</DialogTitle>
          <DialogDescription>{TEXTS[kind].lose}</DialogDescription>
          <div className="grid gap-3 pt-2">
            <DialogClose asChild>
              <Button size="lg">Seguir aprendiendo</Button>
            </DialogClose>
            <Button variant="ghost" className="text-danger" onClick={() => (local?.onBack ? local.onBack() : router.push(exitHref))}>
              Salir
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function LocalCompletion({
  local,
  correct,
  total,
  color,
  onRetry,
}: {
  local: LocalFinish
  correct: number
  total: number
  color: string
  onRetry: () => void
}) {
  return (
    <main className="pt-safe pb-safe mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="grid size-24 place-items-center rounded-full text-white" style={{ backgroundColor: color }}>
        <CircleCheck className="size-12" />
      </span>
      <div className="grid gap-2">
        <h1 className="text-3xl font-black">{local.title}</h1>
        <p className="text-lg font-bold">
          {total ? `${correct} de ${total} ejercicios correctos al primer intento` : 'Lección sin ejercicios'}
        </p>
        <p className="text-muted-foreground">{local.note}</p>
      </div>
      <div className="grid w-full gap-3">
        {local.onBack ? (
          <Button size="lg" onClick={local.onBack}>
            {local.backLabel}
          </Button>
        ) : (
          <Button asChild size="lg">
            <a href={local.backHref}>{local.backLabel}</a>
          </Button>
        )}
        <Button variant="outline" size="lg" onClick={onRetry}>
          Repetir
        </Button>
      </div>
    </main>
  )
}
