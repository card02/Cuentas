'use client'

import { ArrowDown, ArrowUp, ChevronDown, CircleAlert, LoaderCircle, Plus, Save, Trash2, Upload, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { LANG_LABEL } from '@/components/code-block'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { type ApiError, api } from '@/lib/api-client'
import { STEP_KIND_NAMES, blankStep, cleanStep, stepProblems, stepTitle } from '@/lib/step-schema'
import { type CodeBlock, type Media, type StepData, countBlanks } from '@/lib/steps'
import { cn } from '@/lib/utils'

type ImageOption = { src: string; label: string }
type Local = { key: string; id?: string; data: StepData }

const newKey = () => Math.random().toString(36).slice(2, 10)
const toLocal = (steps: { id: string; data: StepData }[]): Local[] => steps.map((s) => ({ key: newKey(), id: s.id, data: s.data }))
const snapshot = (steps: { id?: string; data: StepData }[]) => JSON.stringify(steps.map((s) => [s.id ?? null, cleanStep(s.data)]))

/** Editor de los pasos de una lección: formularios por tipo, orden, validación y guardado. */
export function StepsEditor({
  lessonId,
  initialSteps,
  version,
  images: initialImages,
  color,
}: {
  lessonId: string
  initialSteps: { id: string; data: StepData }[]
  /** Cambia cuando la lección cambió en el servidor (p. ej. al restaurarla). */
  version: string
  images: ImageOption[]
  color: string
}) {
  const router = useRouter()
  const [steps, setSteps] = useState<Local[]>(() => toLocal(initialSteps))
  const [saved, setSaved] = useState(() => snapshot(initialSteps))
  const [synced, setSynced] = useState(version)
  const [open, setOpen] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [images, setImages] = useState(initialImages)
  const [newKind, setNewKind] = useState<StepData['kind']>('concept')
  const dirty = snapshot(steps) !== saved

  // Si la lección cambió en el servidor (restaurar), se recarga, salvo que haya cambios sin guardar.
  if (version !== synced) {
    setSynced(version)
    if (!dirty && snapshot(initialSteps) !== saved) {
      setSteps(toLocal(initialSteps))
      setSaved(snapshot(initialSteps))
      setOpen(null)
    }
  }

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const problems = useMemo(() => steps.map((s) => stepProblems(s.data)), [steps])
  const totalProblems = problems.reduce((n, p) => n + p.length, 0)

  const update = (key: string, data: StepData) => setSteps((all) => all.map((s) => (s.key === key ? { ...s, data } : s)))
  const move = (i: number, d: -1 | 1) =>
    setSteps((all) => {
      const next = [...all]
      const [it] = next.splice(i, 1)
      next.splice(i + d, 0, it!)
      return next
    })
  const remove = (key: string) => setSteps((all) => all.filter((s) => s.key !== key))
  function add() {
    const key = newKey()
    setSteps((all) => [...all, { key, data: blankStep(newKind) }])
    setOpen(key)
    requestAnimationFrame(() => document.getElementById(`step-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  async function save() {
    if (totalProblems) {
      const first = problems.findIndex((p) => p.length)
      setOpen(steps[first]!.key)
      toast.error(`Corrige el paso ${first + 1} antes de guardar`)
      return
    }
    setSaving(true)
    try {
      const body = { steps: steps.map((s) => ({ id: s.id, data: cleanStep(s.data) })) }
      const r = await api<{ steps: { id: string; data: StepData }[] }>(`/api/admin/lessons/${encodeURIComponent(lessonId)}/steps`, {
        method: 'PUT',
        body,
      })
      const next = steps.map((s, i) => ({ ...s, id: r.steps[i]!.id, data: r.steps[i]!.data }))
      setSteps(next)
      setSaved(snapshot(next))
      toast.success('Pasos guardados')
      router.refresh()
    } catch (err) {
      toast.error((err as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-3" data-testid="steps-editor">
      {steps.length === 0 && (
        <p className="rounded-2xl bg-muted p-4 text-center font-semibold text-muted-foreground">
          Sin pasos todavía. Empieza con un concepto y luego agrega ejercicios.
        </p>
      )}
      <ol className="grid gap-3">
        {steps.map((s, i) => {
          const isOpen = open === s.key
          const issues = problems[i]!
          return (
            <li key={s.key} id={`step-${s.key}`} className="scroll-mt-20 rounded-3xl border-2 bg-card" data-testid="step-card">
              <div className="flex items-center gap-1 p-2 pl-3">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left"
                  onClick={() => setOpen(isOpen ? null : s.key)}
                  aria-expanded={isOpen}
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full text-sm font-black text-white" style={{ backgroundColor: color }}>
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-black tracking-wide text-muted-foreground uppercase">{STEP_KIND_NAMES[s.data.kind]}</span>
                    <span className="block truncate font-bold">{stepTitle(s.data)}</span>
                  </span>
                  {issues.length > 0 && <CircleAlert className="size-5 shrink-0 text-danger" aria-label={`${issues.length} por corregir`} />}
                  <ChevronDown className={cn('ml-auto size-5 shrink-0 transition-transform', isOpen && 'rotate-180')} />
                </button>
                <Button variant="ghost" size="icon" aria-label={`Subir paso ${i + 1}`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Bajar paso ${i + 1}`} disabled={i === steps.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown />
                </Button>
                <Button variant="ghost" size="icon" className="text-danger" aria-label={`Quitar paso ${i + 1}`} onClick={() => remove(s.key)}>
                  <Trash2 />
                </Button>
              </div>
              {isOpen && (
                <div className="grid gap-4 border-t-2 p-4">
                  {issues.length > 0 && (
                    <ul className="grid gap-1 rounded-2xl bg-danger-soft p-3 text-sm font-bold text-danger-strong" role="alert">
                      {issues.map((p) => (
                        <li key={p}>• {p}</li>
                      ))}
                    </ul>
                  )}
                  <StepForm step={s.data} onChange={(d) => update(s.key, d)} images={images} onUploaded={(img) => setImages((all) => [img, ...all])} />
                </div>
              )}
            </li>
          )
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-2 rounded-3xl border-2 border-dashed p-3">
        <label htmlFor="new-step-kind" className="text-sm font-bold">
          Nuevo paso:
        </label>
        <select
          id="new-step-kind"
          value={newKind}
          onChange={(e) => setNewKind(e.target.value as StepData['kind'])}
          className="h-10 rounded-xl border-2 border-input bg-card px-3"
        >
          {Object.entries(STEP_KIND_NAMES).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
        <Button variant="outline" size="sm" onClick={add}>
          <Plus /> Agregar
        </Button>
      </div>

      <div className="pb-safe sticky bottom-0 z-20 -mx-4 border-t-2 bg-background/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 text-sm font-bold text-muted-foreground" aria-live="polite">
            {totalProblems
              ? `${totalProblems} ${totalProblems === 1 ? 'detalle' : 'detalles'} por corregir`
              : dirty
                ? 'Tienes cambios sin guardar'
                : 'Todo guardado'}
          </p>
          <Button onClick={() => void save()} disabled={!dirty || saving}>
            {saving ? <LoaderCircle className="animate-spin" /> : <Save />} Guardar pasos
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── Formularios por tipo de paso ────────────────────────────────────────────

function StepForm({
  step,
  onChange,
  images,
  onUploaded,
}: {
  step: StepData
  onChange: (s: StepData) => void
  images: ImageOption[]
  onUploaded: (img: ImageOption) => void
}) {
  const set = (patch: Partial<StepData>) => onChange({ ...step, ...patch } as StepData)
  const imageProps = { images, onUploaded }

  switch (step.kind) {
    case 'concept':
      return (
        <>
          <TextField label="Título" value={step.title} onChange={(title) => set({ title })} max={120} />
          <TextField
            label="Texto"
            value={step.body}
            onChange={(body) => set({ body })}
            multiline
            rows={6}
            max={4000}
            hint="**negrita**, `código`, deja una línea en blanco entre párrafos, viñetas con «- » y listas con «1. »."
          />
          <ImageField value={step.image} onChange={(image) => set({ image })} {...imageProps} />
          <CodeField value={step.code} onChange={(code) => set({ code })} />
          <TextField label="Consejo (opcional)" value={step.tip ?? ''} onChange={(tip) => set({ tip })} multiline rows={2} max={500} />
        </>
      )
    case 'choice':
      return (
        <>
          <TextField label="Pregunta" value={step.prompt} onChange={(prompt) => set({ prompt })} multiline rows={2} max={500} />
          <CodeField value={step.code} onChange={(code) => set({ code })} />
          <ImageField value={step.image} onChange={(image) => set({ image })} {...imageProps} />
          <ListField
            label="Opciones (marca la correcta)"
            items={step.options}
            min={2}
            max={6}
            onChange={(options, removed) => {
              let answer = step.answer
              if (removed !== undefined && removed < answer) answer--
              if (answer >= options.length) answer = options.length - 1
              set({ options, answer })
            }}
            renderBefore={(i) => (
              <input
                type="radio"
                name={`answer-${step.prompt.length}-${step.options.length}`}
                className="size-5 shrink-0 accent-[var(--success)]"
                checked={step.answer === i}
                onChange={() => set({ answer: i })}
                aria-label={`La opción ${i + 1} es la correcta`}
              />
            )}
          />
          <ExplainField value={step.explain} onChange={(explain) => set({ explain })} />
        </>
      )
    case 'truefalse':
      return (
        <>
          <TextField label="Afirmación" value={step.statement} onChange={(statement) => set({ statement })} multiline rows={2} max={500} />
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Respuesta correcta</legend>
            <div className="flex gap-2">
              {[true, false].map((v) => (
                <Button
                  key={String(v)}
                  type="button"
                  size="sm"
                  variant={step.answer === v ? 'default' : 'outline'}
                  aria-pressed={step.answer === v}
                  onClick={() => set({ answer: v })}
                >
                  {v ? 'Verdadero' : 'Falso'}
                </Button>
              ))}
            </div>
          </fieldset>
          <ExplainField value={step.explain} onChange={(explain) => set({ explain })} />
        </>
      )
    case 'fill': {
      const blanks = countBlanks(step.text)
      return (
        <>
          <TextField label="Instrucción" value={step.prompt} onChange={(prompt) => set({ prompt })} max={500} />
          <TextField
            label="Texto con huecos"
            value={step.text}
            onChange={(text) => set({ text })}
            multiline
            rows={4}
            max={1000}
            mono={step.code}
            hint={`Marca cada hueco con ___ (tres guiones bajos). Huecos: ${blanks}.`}
          />
          <label className="flex items-center gap-3 text-sm font-bold">
            <input type="checkbox" className="size-5" checked={!!step.code} onChange={(e) => set({ code: e.target.checked })} />
            Mostrar como código
          </label>
          <ListField label="Respuestas (una por hueco, en orden)" items={step.answers} min={1} max={6} onChange={(answers) => set({ answers })} />
          <ListField label="Palabras de relleno (distractores)" items={step.distractors} min={0} max={8} onChange={(distractors) => set({ distractors })} />
          <ExplainField value={step.explain} onChange={(explain) => set({ explain })} />
        </>
      )
    }
    case 'order':
      return (
        <>
          <TextField label="Instrucción" value={step.prompt} onChange={(prompt) => set({ prompt })} max={500} />
          <ListField label="Elementos en el orden correcto (se mostrarán mezclados)" items={step.items} min={3} max={8} onChange={(items) => set({ items })} numbered />
          <ExplainField value={step.explain} onChange={(explain) => set({ explain })} />
        </>
      )
    case 'match':
      return (
        <>
          <TextField label="Instrucción" value={step.prompt} onChange={(prompt) => set({ prompt })} max={500} />
          <PairsField pairs={step.pairs} onChange={(pairs) => set({ pairs })} />
          <ExplainField value={step.explain} onChange={(explain) => set({ explain })} />
        </>
      )
  }
}

function TextField({
  label,
  value,
  onChange,
  multiline,
  rows = 3,
  max,
  hint,
  mono,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  multiline?: boolean
  rows?: number
  max: number
  hint?: string
  mono?: boolean
}) {
  const id = useId()
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      {multiline ? (
        <Textarea id={id} value={value} rows={rows} maxLength={max} onChange={(e) => onChange(e.target.value)} className={cn('min-h-0', mono && 'font-mono text-sm')} />
      ) : (
        <Input id={id} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  )
}

function ExplainField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <TextField
      label="Explicación (se muestra al responder)"
      value={value}
      onChange={onChange}
      multiline
      rows={2}
      max={1000}
    />
  )
}

function ListField({
  label,
  items,
  onChange,
  min,
  max,
  renderBefore,
  numbered,
}: {
  label: string
  items: string[]
  onChange: (items: string[], removedIndex?: number) => void
  min: number
  max: number
  renderBefore?: (i: number) => React.ReactNode
  numbered?: boolean
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-bold">{label}</legend>
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-2">
          {renderBefore?.(i)}
          {numbered && <span className="w-5 shrink-0 text-right font-black text-muted-foreground">{i + 1}</span>}
          <Input
            value={it}
            maxLength={300}
            aria-label={`${label}: ${i + 1}`}
            onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))}
            className="h-11"
          />
          {numbered && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Subir elemento ${i + 1}`}
              disabled={i === 0}
              onClick={() => {
                const next = [...items]
                ;[next[i - 1], next[i]] = [next[i]!, next[i - 1]!]
                onChange(next)
              }}
            >
              <ArrowUp />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Quitar elemento ${i + 1}`}
            disabled={items.length <= min}
            onClick={() => onChange(items.filter((_, j) => j !== i), i)}
          >
            <X />
          </Button>
        </div>
      ))}
      {items.length < max && (
        <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => onChange([...items, ''])}>
          <Plus /> Agregar
        </Button>
      )}
    </fieldset>
  )
}

function PairsField({ pairs, onChange }: { pairs: [string, string][]; onChange: (p: [string, string][]) => void }) {
  const setPair = (i: number, side: 0 | 1, v: string) =>
    onChange(pairs.map((p, j) => (j === i ? ((side === 0 ? [v, p[1]] : [p[0], v]) as [string, string]) : p)))
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-bold">Pares (término → definición)</legend>
      {pairs.map((p, i) => (
        <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-2xl bg-muted/50 p-2 sm:grid-cols-[1fr_1fr_auto]">
          <Input value={p[0]} maxLength={120} aria-label={`Término ${i + 1}`} placeholder="Término" onChange={(e) => setPair(i, 0, e.target.value)} className="h-11" />
          <Input
            value={p[1]}
            maxLength={200}
            aria-label={`Definición ${i + 1}`}
            placeholder="Definición"
            onChange={(e) => setPair(i, 1, e.target.value)}
            className="col-start-1 h-11 sm:col-start-auto"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="row-span-2 row-start-1 sm:row-span-1"
            style={{ gridColumnStart: 2 }}
            aria-label={`Quitar par ${i + 1}`}
            disabled={pairs.length <= 3}
            onClick={() => onChange(pairs.filter((_, j) => j !== i))}
          >
            <X />
          </Button>
        </div>
      ))}
      {pairs.length < 6 && (
        <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => onChange([...pairs, ['', '']])}>
          <Plus /> Agregar par
        </Button>
      )}
    </fieldset>
  )
}

function CodeField({ value, onChange }: { value?: CodeBlock; onChange: (c: CodeBlock | undefined) => void }) {
  const id = useId()
  return (
    <fieldset className="grid gap-2 rounded-2xl border-2 border-dashed p-3">
      <label className="flex items-center gap-3 text-sm font-bold">
        <input
          type="checkbox"
          className="size-5"
          checked={!!value}
          onChange={(e) => onChange(e.target.checked ? { lang: 'sql', text: '' } : undefined)}
        />
        Incluir un bloque de código
      </label>
      {value && (
        <>
          <select
            aria-label="Lenguaje del código"
            value={value.lang}
            onChange={(e) => onChange({ ...value, lang: e.target.value })}
            className="h-10 justify-self-start rounded-xl border-2 border-input bg-card px-3"
          >
            {Object.entries(LANG_LABEL).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <Textarea
            id={id}
            aria-label="Código"
            value={value.text}
            rows={5}
            maxLength={3000}
            spellCheck={false}
            onChange={(e) => onChange({ ...value, text: e.target.value })}
            className="min-h-0 font-mono text-sm"
          />
        </>
      )}
    </fieldset>
  )
}

function ImageField({
  value,
  onChange,
  images,
  onUploaded,
}: {
  value?: Media
  onChange: (m: Media | undefined) => void
  images: ImageOption[]
  onUploaded: (img: ImageOption) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function upload(file: File) {
    setUploading(true)
    try {
      const r = await api<{ src: string; name: string }>('/api/admin/media', {
        raw: file,
        contentType: file.type || 'application/octet-stream',
        headers: { 'X-File-Name': encodeURIComponent(file.name) },
      })
      onUploaded({ src: r.src, label: `Subida: ${r.name}` })
      onChange({ src: r.src, alt: value?.alt ?? '', caption: value?.caption })
      toast.success('Imagen subida')
    } catch (err) {
      toast.error((err as ApiError).message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <fieldset className="grid gap-2 rounded-2xl border-2 border-dashed p-3">
      <legend className="px-1 text-sm font-bold">Imagen (opcional)</legend>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Imagen"
          value={value?.src ?? ''}
          onChange={(e) => onChange(e.target.value ? { src: e.target.value, alt: value?.alt ?? '', caption: value?.caption } : undefined)}
          className="h-10 min-w-0 flex-1 rounded-xl border-2 border-input bg-card px-3"
        >
          <option value="">Sin imagen</option>
          {images.map((img) => (
            <option key={img.src} value={img.src}>
              {img.label}
            </option>
          ))}
        </select>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="sr-only"
          aria-label="Subir imagen"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void upload(f)
          }}
        />
        <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? <LoaderCircle className="animate-spin" /> : <Upload />} Subir
        </Button>
      </div>
      {value && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value.src} alt="" className="max-h-48 w-full rounded-xl border-2 bg-white object-contain" />
          <Input
            aria-label="Texto alternativo de la imagen"
            placeholder="Describe la imagen (para lectores de pantalla)"
            value={value.alt}
            maxLength={200}
            onChange={(e) => onChange({ ...value, alt: e.target.value })}
            className="h-11"
          />
          <Input
            aria-label="Pie de imagen"
            placeholder="Pie de imagen (opcional)"
            value={value.caption ?? ''}
            maxLength={200}
            onChange={(e) => onChange({ ...value, caption: e.target.value })}
            className="h-11"
          />
        </>
      )}
    </fieldset>
  )
}
