'use client'

import confetti from 'canvas-confetti'
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  CircleX,
  Eye,
  Flame,
  Gem,
  Lightbulb,
  LoaderCircle,
  Play,
  RotateCcw,
  Table2,
  Target,
  Trophy,
} from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { LabChallenge } from '@content/lab/challenges'
import type { LabTable } from '@content/lab/tienda'
import { NewAchievements } from '@/components/achievements'
import { CodeBlock } from '@/components/code-block'
import { InlineText } from '@/components/rich-text'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { api, type ApiError } from '@/lib/api-client'
import { compareResults, translateError, type Verdict } from '@/lib/sql-lab/compare'
import { getSqlEngine, useEngineStatus } from '@/lib/sql-lab/engine'
import type { QueryError, QueryResult } from '@/lib/sql-lab/protocol'
import { cn, plural } from '@/lib/utils'
import type { LabResult } from '@/server/services/lab'
import { ResultsTable } from './results-table'
import { SchemaView } from './schema-view'
import { SqlEditor, type SqlEditorHandle } from './sql-editor'

const LEVEL_LABEL = { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado' } as const

const FREE_STARTER = 'SELECT *\nFROM clientes\nLIMIT 10;'

type Output = { kind: 'result'; result: QueryResult } | { kind: 'error'; error: QueryError }

export function LabWorkbench({
  challenge,
  number,
  next,
  solvedBefore,
  tables,
}: {
  /** null = consulta libre (sin calificar). */
  challenge: LabChallenge | null
  number?: number
  next: { id: string; title: string } | null
  solvedBefore: boolean
  tables: LabTable[]
}) {
  const engine = getSqlEngine()
  const status = useEngineStatus()
  const editor = useRef<SqlEditorHandle>(null)
  const storageKey = `aprende:lab:${challenge?.id ?? 'libre'}`
  const [sql, setSql] = useState(challenge?.starter ?? FREE_STARTER)
  const [output, setOutput] = useState<Output | null>(null)
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [expected, setExpected] = useState<QueryResult | null>(null)
  const [showExpected, setShowExpected] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [showSolution, setShowSolution] = useState(false)
  const [schemaOpen, setSchemaOpen] = useState(false)
  const [busy, setBusy] = useState<null | 'run' | 'check'>(null)
  const [fails, setFails] = useState(0)
  const [success, setSuccess] = useState<LabResult | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const solved = solvedBefore || !!success

  // Carga el motor al entrar y recupera el borrador guardado en este dispositivo.
  useEffect(() => {
    engine.start().catch(() => {})
    const draft = localStorage.getItem(storageKey)
    if (draft) setSql(draft)
  }, [engine, storageKey])

  useEffect(() => {
    const t = setTimeout(() => localStorage.setItem(storageKey, sql), 300)
    return () => clearTimeout(t)
  }, [sql, storageKey])

  async function run() {
    if (busy) return
    setBusy('run')
    setVerdict(null)
    const out = await engine.run(sql)
    setOutput(out.ok ? { kind: 'result', result: out.result } : { kind: 'error', error: out.error })
    setBusy(null)
  }

  async function save(attempts: number) {
    if (!challenge) return
    setSaveError(null)
    try {
      const r = await api<LabResult>(`/api/lab/${challenge.id}/solve`, { body: { query: sql, attempts } })
      setSuccess(r)
      confetti({ particleCount: 110, spread: 75, origin: { y: 0.7 }, disableForReducedMotion: true })
    } catch (err) {
      setSaveError((err as ApiError).message)
    }
  }

  async function check() {
    if (!challenge || busy) return
    setBusy('check')
    setShowExpected(false)
    const out = await engine.run(sql)
    if (!out.ok) {
      setOutput({ kind: 'error', error: out.error })
      setVerdict({ ok: false, reason: 'error', message: 'Tu consulta tiene un error. Corrígelo y vuelve a intentarlo.' })
      setFails((f) => f + 1)
      setBusy(null)
      return
    }
    setOutput({ kind: 'result', result: out.result })
    let exp = expected
    if (!exp) {
      const e = await engine.run(challenge.solution)
      if (!e.ok) {
        setVerdict({ ok: false, reason: 'error', message: 'No se pudo calcular el resultado esperado. Reinicia la base e inténtalo de nuevo.' })
        setBusy(null)
        return
      }
      exp = e.result
      setExpected(exp)
    }
    const v = compareResults(out.result, exp, challenge.ordered)
    setVerdict(v)
    if (v.ok) await save(fails + 1)
    else setFails((f) => f + 1)
    setBusy(null)
  }

  const ready = status === 'ready'
  const translated = output?.kind === 'error' ? translateError(output.error.message) : null

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="pt-safe sticky top-0 z-30 border-b-2 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center gap-3 px-4">
          <Link
            href="/practicar#laboratorio"
            className="grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted"
            aria-label="Volver a los retos"
          >
            <ArrowLeft className="size-6" strokeWidth={2.6} />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-black tracking-wider text-muted-foreground uppercase">
              {challenge ? `Reto ${number} · ${LEVEL_LABEL[challenge.level]}` : 'Laboratorio SQL'}
            </p>
            <h1 className="truncate text-lg leading-tight font-black">{challenge?.title ?? 'Consulta libre'}</h1>
          </div>
          <EngineBadge status={status} />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-4 px-4 pt-4 pb-36">
        <section className="grid gap-3 rounded-3xl border-2 bg-card p-4">
          <p className="text-[17px] leading-relaxed font-semibold">
            <InlineText
              text={
                challenge?.prompt ??
                'Escribe cualquier consulta sobre la base de la tienda y presiona **Ejecutar**. Los cambios (INSERT, UPDATE, DELETE) se deshacen solos.'
              }
            />
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {challenge?.concepts.map((c) => (
              <span key={c} className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">
                {c}
              </span>
            ))}
            {challenge && (
              <span className="inline-flex items-center gap-1 rounded-full bg-xp/15 px-2.5 py-1 text-xs font-black text-xp">
                <Gem className="size-3.5" /> {challenge.xp} XP
              </span>
            )}
            {solved && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-black text-success-strong">
                <CircleCheck className="size-3.5" /> Resuelto
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {challenge && (
              <Button variant="outline" size="sm" onClick={() => setShowHint((h) => !h)} aria-expanded={showHint}>
                <Lightbulb /> {showHint ? 'Ocultar pista' : 'Pista'}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setSchemaOpen(true)}>
              <Table2 /> Ver tablas
            </Button>
          </div>
          {showHint && challenge && (
            <p className="animate-pop rounded-2xl bg-xp/10 p-3 text-[15px] font-semibold">
              <Lightbulb className="mr-1 inline size-4 text-xp" /> {challenge.hint}
            </p>
          )}
        </section>

        <SqlEditor ref={editor} value={sql} onChange={setSql} onRun={() => void (challenge ? check() : run())} />

        {status === 'loading' && (
          <div className="flex items-center gap-3 rounded-2xl border-2 border-dashed p-4 text-sm font-semibold text-muted-foreground" role="status">
            <LoaderCircle className="size-5 shrink-0 animate-spin text-primary" />
            Preparando la base de datos en tu dispositivo… (solo la primera vez tarda unos segundos)
          </div>
        )}
        {status === 'error' && (
          <div className="grid gap-3 rounded-2xl bg-danger-soft p-4 text-danger-strong" role="alert">
            <p className="font-bold">No se pudo iniciar la base de datos: {engine.error}</p>
            <Button variant="outline" size="sm" className="justify-self-start" onClick={() => void engine.reset().catch(() => {})}>
              <RotateCcw /> Reintentar
            </Button>
          </div>
        )}

        {verdict && (
          <div
            className={cn(
              'flex animate-pop gap-3 rounded-2xl p-4',
              verdict.ok ? 'bg-success-soft text-success-strong' : 'bg-danger-soft text-danger-strong',
            )}
            role="status"
            aria-live="polite"
          >
            {verdict.ok ? (
              <CircleCheck className="size-8 shrink-0 fill-success text-success-soft" />
            ) : (
              <CircleX className="size-8 shrink-0 fill-danger text-danger-soft" />
            )}
            <div className="grid gap-2">
              <p className="text-lg font-black">{verdict.ok ? '¡Correcto! El resultado coincide.' : 'Todavía no'}</p>
              {!verdict.ok && <p className="font-semibold">{verdict.message}</p>}
              {saveError && (
                <p className="font-bold text-danger">
                  No se pudo guardar: {saveError}{' '}
                  <button type="button" className="underline" onClick={() => void save(fails + 1)}>
                    Reintentar
                  </button>
                </p>
              )}
              {!verdict.ok && (
                <div className="flex flex-wrap gap-2">
                  {expected && verdict.reason !== 'error' && (
                    <Button variant="outline" size="sm" onClick={() => setShowExpected((s) => !s)}>
                      <Eye /> {showExpected ? 'Ocultar esperado' : 'Ver resultado esperado'}
                    </Button>
                  )}
                  {fails >= 2 && !showSolution && (
                    <Button variant="outline" size="sm" onClick={() => setShowSolution(true)}>
                      <Lightbulb /> Ver una solución
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {showSolution && challenge && (
          <div className="grid gap-2">
            <CodeBlock code={challenge.solution} lang="sql" />
            <Button
              variant="outline"
              size="sm"
              className="justify-self-start"
              onClick={() => {
                setSql(challenge.solution)
                setShowSolution(false)
              }}
            >
              Copiar al editor
            </Button>
          </div>
        )}

        {output?.kind === 'error' && (
          <div className="grid gap-1 rounded-2xl border-2 border-danger/40 bg-card p-4" role="alert">
            <p className="font-bold text-danger-strong">{translated ?? 'Postgres respondió con un error:'}</p>
            <p className="font-mono text-sm text-muted-foreground">{output.error.message}</p>
            {output.error.hint && <p className="text-sm font-semibold">Sugerencia: {output.error.hint}</p>}
          </div>
        )}

        {output?.kind === 'result' && (
          <section className="grid gap-2" aria-label="Resultado de tu consulta">
            <h2 className="text-sm font-black tracking-wider text-muted-foreground uppercase">
              Tu resultado ·{' '}
              {output.result.columns.length ? plural(output.result.rowCount, 'fila', 'filas') : 'sin tabla'} · {output.result.ms} ms
            </h2>
            <ResultsTable result={output.result} caption="Resultado de tu consulta" />
          </section>
        )}

        {showExpected && expected && (
          <section className="grid gap-2" aria-label="Resultado esperado">
            <h2 className="text-sm font-black tracking-wider text-success-strong uppercase">
              Resultado esperado · {plural(expected.rowCount, 'fila', 'filas')}
            </h2>
            <ResultsTable result={expected} caption="Resultado esperado" />
          </section>
        )}
      </main>

      <footer className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t-2 bg-background">
        <div className={cn('mx-auto grid w-full max-w-3xl gap-3 px-4 pt-3 pb-4', challenge && 'grid-cols-2')}>
          <Button
            size="lg"
            variant={challenge ? 'outline' : 'default'}
            disabled={!ready || !!busy}
            onClick={() => void run()}
          >
            {busy === 'run' ? <LoaderCircle className="animate-spin" /> : <Play />} Ejecutar
          </Button>
          {challenge && (
            <Button size="lg" disabled={!ready || !!busy} onClick={() => void check()} id="primary-action">
              {busy === 'check' ? <LoaderCircle className="animate-spin" /> : <CircleCheck />} Comprobar
            </Button>
          )}
        </div>
      </footer>

      <Dialog open={schemaOpen} onOpenChange={setSchemaOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogTitle>Tablas de la tienda</DialogTitle>
          <DialogDescription>Toca un nombre para escribirlo en tu consulta.</DialogDescription>
          <SchemaView
            tables={tables}
            onInsert={(text) => {
              setSchemaOpen(false)
              editor.current?.insert(text)
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!success} onOpenChange={(open) => !open && setSuccess(null)}>
        <DialogContent>
          {success && (
            <div className="grid gap-5 text-center">
              <div className="mx-auto grid size-20 animate-pop place-items-center rounded-full bg-success text-white">
                <Trophy className="size-10" />
              </div>
              <div className="grid gap-1">
                <DialogTitle className="text-2xl">¡Reto resuelto!</DialogTitle>
                <DialogDescription>
                  {success.firstTime
                    ? `Ganaste ${success.xp} XP. Llevas ${success.solvedCount} de ${success.total} retos.`
                    : 'Ya lo habías resuelto antes: ¡buen repaso!'}
                </DialogDescription>
              </div>
              <ul className="grid gap-2 empty:hidden">
                {success.leveledUp && <Celebration icon={Trophy} text={`¡Subiste al nivel ${success.stats.level.level}!`} cls="text-xp" />}
                {success.streakExtended && (
                  <Celebration icon={Flame} text={`¡Racha de ${plural(success.stats.streak.current, 'día', 'días')}!`} cls="text-streak" />
                )}
                {success.goalJustReached && <Celebration icon={Target} text="¡Cumpliste tu meta diaria!" cls="text-success" />}
              </ul>
              <NewAchievements items={success.newAchievements} />
              <div className="grid gap-3">
                {next ? (
                  <Button asChild size="lg">
                    <Link href={`/laboratorio/${next.id}`}>
                      Siguiente reto <ArrowRight />
                    </Link>
                  </Button>
                ) : (
                  <Button asChild size="lg">
                    <Link href="/practicar#laboratorio">Ver todos los retos</Link>
                  </Button>
                )}
                <Button variant="ghost" onClick={() => setSuccess(null)}>
                  Quedarme aquí
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Celebration({ icon: Icon, text, cls }: { icon: typeof Trophy; text: string; cls: string }) {
  return (
    <li className="flex animate-pop items-center justify-center gap-2 rounded-2xl bg-muted p-3 font-extrabold">
      <Icon className={cn('size-6', cls)} /> {text}
    </li>
  )
}

function EngineBadge({ status }: { status: ReturnType<typeof useEngineStatus> }) {
  const label = status === 'ready' ? 'Postgres listo' : status === 'error' ? 'Sin conexión' : 'Cargando…'
  return (
    <span
      className={cn(
        'hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold min-[380px]:inline-flex',
        status === 'ready' ? 'bg-success-soft text-success-strong' : status === 'error' ? 'bg-danger-soft text-danger-strong' : 'bg-muted text-muted-foreground',
      )}
    >
      {status === 'ready' || status === 'error' ? (
        <span className={cn('size-2 rounded-full', status === 'ready' ? 'bg-success' : 'bg-danger')} />
      ) : (
        <LoaderCircle className="size-3.5 animate-spin" />
      )}
      {label}
    </span>
  )
}
