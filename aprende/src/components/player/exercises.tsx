'use client'

import { Check, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CodeBlock } from '@/components/code-block'
import { Illustration } from '@/components/illustration'
import { InlineText } from '@/components/rich-text'
import {
  BLANK,
  KIND_LABEL,
  shuffle,
  shuffleNotIdentity,
  type ChoiceStep,
  type ExerciseStep,
  type FillStep,
  type MatchStep,
  type OrderStep,
  type TrueFalseStep,
} from '@/lib/steps'
import { cn, seededRandom } from '@/lib/utils'

export type ExerciseProps<S extends ExerciseStep> = {
  step: S
  /** Respuesta lista para calificar, o null si todavía no está completa. */
  onChange: (value: unknown) => void
  /** Después de "Comprobar": ya no se puede cambiar y se muestran los resultados. */
  locked: boolean
  /** Resultado de la comprobación (si ya se comprobó). */
  correct: boolean | null
  seed: string
}

function Prompt({ kind, text }: { kind: ExerciseStep['kind']; text: string }) {
  return (
    <div className="grid gap-1">
      <p className="text-sm font-black tracking-wider text-primary uppercase">{KIND_LABEL[kind]}</p>
      <h2 className="text-xl leading-snug font-extrabold sm:text-2xl">
        <InlineText text={text} />
      </h2>
    </div>
  )
}

const tile =
  'press min-h-12 rounded-2xl border-2 bg-card px-4 py-2.5 text-left font-bold transition-colors disabled:cursor-default'

// ─── Opción múltiple ─────────────────────────────────────────────────────────

export function ChoiceExercise({ step, onChange, locked, correct, seed }: ExerciseProps<ChoiceStep>) {
  const order = useMemo(() => shuffle(step.options.map((_, i) => i), seededRandom(seed)), [step, seed])
  const [selected, setSelected] = useState<number | null>(null)
  return (
    <div className="grid gap-5 animate-pop">
      <Prompt kind="choice" text={step.prompt} />
      {step.image && <Illustration image={step.image} />}
      {step.code && <CodeBlock code={step.code.text} lang={step.code.lang} />}
      <div className="grid gap-3" role="radiogroup">
        {order.map((optIndex, i) => {
          const isSel = selected === optIndex
          const showRight = locked && optIndex === step.answer
          const showWrong = locked && isSel && !correct
          return (
            <button
              key={optIndex}
              type="button"
              role="radio"
              aria-checked={isSel}
              disabled={locked}
              onClick={() => {
                setSelected(optIndex)
                onChange(optIndex)
              }}
              className={cn(
                tile,
                'flex items-center gap-3',
                isSel && !locked && 'border-primary bg-accent [--press-shadow:var(--primary-shadow)]',
                showRight && 'border-success bg-success-soft text-success-strong [--press-shadow:var(--success-shadow)]',
                showWrong && 'animate-shake border-danger bg-danger-soft text-danger-strong [--press-shadow:var(--danger-shadow)]',
              )}
            >
              <span
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-lg border-2 text-sm font-black',
                  isSel && !locked ? 'border-primary text-primary' : 'text-muted-foreground',
                )}
              >
                {showRight ? <Check className="size-4" strokeWidth={3} /> : showWrong ? <X className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className="flex-1">
                <InlineText text={step.options[optIndex] ?? ''} />
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Verdadero o falso ───────────────────────────────────────────────────────

export function TrueFalseExercise({ step, onChange, locked, correct }: ExerciseProps<TrueFalseStep>) {
  const [selected, setSelected] = useState<boolean | null>(null)
  return (
    <div className="grid gap-5 animate-pop">
      <p className="text-sm font-black tracking-wider text-primary uppercase">{KIND_LABEL.truefalse}</p>
      <blockquote className="rounded-3xl border-2 bg-card p-5 text-xl leading-snug font-extrabold">
        <InlineText text={step.statement} />
      </blockquote>
      <div className="grid grid-cols-2 gap-3">
        {[true, false].map((v) => {
          const isSel = selected === v
          const showRight = locked && v === step.answer
          const showWrong = locked && isSel && !correct
          return (
            <button
              key={String(v)}
              type="button"
              disabled={locked}
              aria-pressed={isSel}
              onClick={() => {
                setSelected(v)
                onChange(v)
              }}
              className={cn(
                tile,
                'flex h-28 flex-col items-center justify-center gap-2 text-center text-lg',
                isSel && !locked && 'border-primary bg-accent [--press-shadow:var(--primary-shadow)]',
                showRight && 'border-success bg-success-soft text-success-strong [--press-shadow:var(--success-shadow)]',
                showWrong && 'animate-shake border-danger bg-danger-soft text-danger-strong [--press-shadow:var(--danger-shadow)]',
              )}
            >
              {v ? <Check className="size-8" strokeWidth={3} /> : <X className="size-8" strokeWidth={3} />}
              {v ? 'Verdadero' : 'Falso'}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Completar espacios ──────────────────────────────────────────────────────

export function FillExercise({ step, onChange, locked, correct, seed }: ExerciseProps<FillStep>) {
  const bank = useMemo(() => shuffle([...step.answers, ...step.distractors], seededRandom(seed)), [step, seed])
  const blanks = step.answers.length
  const [slots, setSlots] = useState<(number | null)[]>(() => Array(blanks).fill(null))
  const used = new Set(slots.filter((s): s is number => s !== null))
  const parts = step.text.split(BLANK)

  function update(next: (number | null)[]) {
    setSlots(next)
    onChange(next.every((s) => s !== null) ? next.map((s) => bank[s as number]) : null)
  }

  return (
    <div className="grid gap-5 animate-pop">
      <Prompt kind="fill" text={step.prompt} />
      <div
        className={cn(
          'rounded-3xl border-2 bg-card p-5 leading-[2.6]',
          step.code ? 'font-mono text-[15px] whitespace-pre-wrap' : 'text-lg font-semibold',
        )}
      >
        {parts.map((part, i) => (
          <span key={i}>
            {part}
            {i < blanks && (
              <button
                type="button"
                disabled={locked || slots[i] === null}
                onClick={() => update(slots.map((s, j) => (j === i ? null : s)))}
                className={cn(
                  'mx-0.5 inline-flex min-w-16 items-center justify-center rounded-xl border-2 border-dashed px-2 align-middle leading-9 font-bold',
                  slots[i] !== null && 'border-solid border-primary bg-accent text-accent-foreground',
                  locked && correct && 'border-success bg-success-soft text-success-strong',
                  locked && !correct && 'border-danger bg-danger-soft text-danger-strong',
                )}
                aria-label={slots[i] !== null ? `Quitar ${bank[slots[i] as number]}` : `Espacio ${i + 1} vacío`}
              >
                {slots[i] !== null ? bank[slots[i] as number] : ' '}
              </button>
            )}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2.5">
        {bank.map((word, i) => (
          <button
            key={i}
            type="button"
            disabled={locked || used.has(i)}
            data-testid="bank-tile"
            onClick={() => {
              const target = slots.findIndex((s) => s === null)
              if (target >= 0) update(slots.map((s, j) => (j === target ? i : s)))
            }}
            className={cn(tile, 'font-mono text-[15px]', used.has(i) && 'invisible')}
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Ordenar ─────────────────────────────────────────────────────────────────

export function OrderExercise({ step, onChange, locked, correct, seed }: ExerciseProps<OrderStep>) {
  const shuffled = useMemo(() => shuffleNotIdentity(step.items, seededRandom(seed)), [step, seed])
  const [picked, setPicked] = useState<number[]>([])

  function update(next: number[]) {
    setPicked(next)
    onChange(next.length === shuffled.length ? next.map((i) => shuffled[i]) : null)
  }

  return (
    <div className="grid gap-5 animate-pop">
      <Prompt kind="order" text={step.prompt} />
      <ol
        className={cn(
          'grid min-h-24 gap-2 rounded-3xl border-2 border-dashed p-3',
          locked && (correct ? 'border-solid border-success bg-success-soft' : 'border-solid border-danger bg-danger-soft'),
        )}
        aria-label="Tu orden"
      >
        {picked.length === 0 && <li className="self-center text-center text-muted-foreground">Toca los elementos en el orden correcto</li>}
        {picked.map((idx, pos) => (
          <li key={idx}>
            <button
              type="button"
              disabled={locked}
              onClick={() => update(picked.filter((p) => p !== idx))}
              className={cn(tile, 'flex w-full items-center gap-3 animate-pop')}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-black text-primary-foreground">
                {pos + 1}
              </span>
              <InlineText text={shuffled[idx] ?? ''} />
            </button>
          </li>
        ))}
      </ol>
      <div className="grid gap-2">
        {shuffled.map((item, i) => (
          <button
            key={i}
            type="button"
            disabled={locked || picked.includes(i)}
            data-testid="bank-tile"
            onClick={() => update([...picked, i])}
            className={cn(tile, picked.includes(i) && 'invisible')}
          >
            <InlineText text={item} />
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Emparejar ───────────────────────────────────────────────────────────────

export function MatchExercise({ step, onChange, locked, seed }: ExerciseProps<MatchStep>) {
  const rand = useMemo(() => seededRandom(seed), [seed])
  const lefts = useMemo(() => shuffle(step.pairs.map((_, i) => i), rand), [step, rand])
  const rights = useMemo(() => shuffleNotIdentity(step.pairs.map((_, i) => i), rand), [step, rand])
  const [selLeft, setSelLeft] = useState<number | null>(null)
  const [selRight, setSelRight] = useState<number | null>(null)
  const [matched, setMatched] = useState<Set<number>>(new Set())
  const [wrong, setWrong] = useState<{ l: number; r: number } | null>(null)
  const [mistakes, setMistakes] = useState(0)

  function attempt(l: number | null, r: number | null) {
    if (l === null || r === null) return
    if (l === r) {
      const next = new Set(matched).add(l)
      setMatched(next)
      setSelLeft(null)
      setSelRight(null)
      if (next.size === step.pairs.length) onChange({ mistakes })
    } else {
      setMistakes((m) => m + 1)
      setWrong({ l, r })
      if (typeof navigator !== 'undefined') navigator.vibrate?.(80)
      setTimeout(() => {
        setWrong(null)
        setSelLeft(null)
        setSelRight(null)
      }, 450)
    }
  }

  const item = (side: 'l' | 'r', pairIndex: number) => {
    const isMatched = matched.has(pairIndex)
    const isSel = side === 'l' ? selLeft === pairIndex : selRight === pairIndex
    const isWrong = wrong && (side === 'l' ? wrong.l === pairIndex : wrong.r === pairIndex)
    const text = step.pairs[pairIndex]?.[side === 'l' ? 0 : 1] ?? ''
    return (
      <button
        key={`${side}${pairIndex}`}
        type="button"
        disabled={locked || isMatched || !!wrong}
        aria-pressed={isSel}
        data-testid={side === 'l' ? 'match-left' : 'match-right'}
        onClick={() => {
          if (side === 'l') {
            setSelLeft(pairIndex)
            attempt(pairIndex, selRight)
          } else {
            setSelRight(pairIndex)
            attempt(selLeft, pairIndex)
          }
        }}
        className={cn(
          tile,
          'min-h-16 px-3 text-center text-[15px] leading-tight',
          isSel && 'border-primary bg-accent [--press-shadow:var(--primary-shadow)]',
          isMatched && 'border-success bg-success-soft text-success-strong opacity-60 [--press-shadow:var(--success-shadow)]',
          isWrong && 'animate-shake border-danger bg-danger-soft text-danger-strong',
        )}
      >
        {text}
      </button>
    )
  }

  return (
    <div className="grid gap-5 animate-pop">
      <Prompt kind="match" text={step.prompt} />
      <div className="grid grid-cols-2 gap-3">
        <div className="grid content-start gap-3">{lefts.map((i) => item('l', i))}</div>
        <div className="grid content-start gap-3">{rights.map((i) => item('r', i))}</div>
      </div>
      {mistakes > 0 && !locked && (
        <p className="text-center text-sm font-bold text-muted-foreground">
          Errores: {mistakes}
        </p>
      )}
    </div>
  )
}

export function ExerciseView(props: ExerciseProps<ExerciseStep>) {
  const { step } = props
  switch (step.kind) {
    case 'choice':
      return <ChoiceExercise {...props} step={step} />
    case 'truefalse':
      return <TrueFalseExercise {...props} step={step} />
    case 'fill':
      return <FillExercise {...props} step={step} />
    case 'order':
      return <OrderExercise {...props} step={step} />
    case 'match':
      return <MatchExercise {...props} step={step} />
  }
}
