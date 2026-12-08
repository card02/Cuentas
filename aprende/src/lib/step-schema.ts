import { z } from 'zod'
import { type StepData, validateStep } from './steps'

/**
 * Forma válida de cada paso de una lección. La usan el editor de contenido (en el navegador)
 * y el servidor, que vuelve a revisar todo antes de guardar.
 */

/** Solo imágenes de la propia app: ilustraciones incluidas o subidas desde el editor. */
export const MEDIA_SRC = /^\/(ilustraciones\/[\w.-]+\.(svg|png|jpe?g|webp)|api\/media\/[0-9a-f-]{36})$/

const text = (max: number, label: string) => z.string().trim().max(max, `${label}: máximo ${max} caracteres`)
const required = (max: number, label: string) => text(max, label).min(1, `${label}: no puede quedar vacío`)

const media = z.object({
  src: z.string().regex(MEDIA_SRC, 'La imagen debe ser una ilustración de la app o una imagen subida al editor'),
  alt: required(200, 'Texto alternativo de la imagen'),
  caption: text(200, 'Pie de imagen').optional(),
})

const code = z.object({
  lang: z.string().regex(/^[a-z]{1,12}$/, 'Lenguaje de código no válido'),
  text: required(3000, 'Código'),
})

const explain = required(1000, 'Explicación')
const item = required(300, 'Elemento')

export const stepDataSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('concept'),
    title: required(120, 'Título'),
    body: required(4000, 'Texto'),
    image: media.optional(),
    code: code.optional(),
    tip: text(500, 'Consejo').optional(),
  }),
  z.object({
    kind: z.literal('choice'),
    prompt: required(500, 'Pregunta'),
    code: code.optional(),
    image: media.optional(),
    options: z.array(item).min(2, 'Necesita al menos 2 opciones').max(6, 'Máximo 6 opciones'),
    answer: z.number().int().min(0),
    explain,
  }),
  z.object({
    kind: z.literal('truefalse'),
    statement: required(500, 'Afirmación'),
    answer: z.boolean(),
    explain,
  }),
  z.object({
    kind: z.literal('fill'),
    prompt: required(500, 'Instrucción'),
    text: required(1000, 'Texto con huecos'),
    answers: z.array(required(80, 'Respuesta')).min(1).max(6),
    distractors: z.array(required(80, 'Distractor')).max(8),
    code: z.boolean().optional(),
    explain,
  }),
  z.object({
    kind: z.literal('order'),
    prompt: required(500, 'Instrucción'),
    items: z.array(item).min(3, 'Necesita al menos 3 elementos').max(8, 'Máximo 8 elementos'),
    explain,
  }),
  z.object({
    kind: z.literal('match'),
    prompt: required(500, 'Instrucción'),
    pairs: z.array(z.tuple([required(120, 'Término'), required(200, 'Definición')])).min(3, 'Necesita al menos 3 pares').max(6, 'Máximo 6 pares'),
    explain,
  }),
])

/** Quita campos opcionales vacíos (p. ej. un consejo en blanco) antes de validar. */
export function cleanStep(step: StepData): StepData {
  const s = { ...step } as Record<string, unknown>
  for (const k of ['tip', 'caption']) if (typeof s[k] === 'string' && !(s[k] as string).trim()) delete s[k]
  if (s.image && typeof s.image === 'object' && !(s.image as { src?: string }).src) delete s.image
  if (s.image && typeof s.image === 'object' && !(s.image as { caption?: string }).caption?.trim()) {
    const { caption: _c, ...rest } = s.image as Record<string, unknown>
    s.image = rest
  }
  if (s.code && typeof s.code === 'object' && !(s.code as { text?: string }).text?.trim()) delete s.code
  if (s.kind === 'fill' && !s.code) delete s.code
  return s as StepData
}

/** Problemas de un paso (forma y reglas de cada tipo), en español. Vacío si está bien. */
export function stepProblems(step: StepData): string[] {
  const parsed = stepDataSchema.safeParse(cleanStep(step))
  if (!parsed.success) return [...new Set(parsed.error.issues.map((i) => i.message))]
  return validateStep(parsed.data as StepData)
}

export const STEP_KIND_NAMES: Record<StepData['kind'], string> = {
  concept: 'Concepto',
  choice: 'Opción múltiple',
  truefalse: 'Verdadero o falso',
  fill: 'Completar',
  order: 'Ordenar',
  match: 'Emparejar',
}

/** Paso nuevo de cada tipo, con valores de ejemplo para editar. */
export function blankStep(kind: StepData['kind']): StepData {
  switch (kind) {
    case 'concept':
      return { kind, title: '', body: '' }
    case 'choice':
      return { kind, prompt: '', options: ['', ''], answer: 0, explain: '' }
    case 'truefalse':
      return { kind, statement: '', answer: true, explain: '' }
    case 'fill':
      return { kind, prompt: 'Completa el texto', text: '', answers: [''], distractors: [], explain: '' }
    case 'order':
      return { kind, prompt: 'Ordena los pasos', items: ['', '', ''], explain: '' }
    case 'match':
      return { kind, prompt: 'Une cada término con su definición', pairs: [['', ''], ['', ''], ['', '']], explain: '' }
  }
}

/** Resumen corto de un paso para la lista del editor. */
export function stepTitle(step: StepData): string {
  const t =
    step.kind === 'concept' ? step.title : step.kind === 'truefalse' ? step.statement : step.prompt
  return t.replace(/\*\*|`/g, '').trim() || '(sin texto)'
}
