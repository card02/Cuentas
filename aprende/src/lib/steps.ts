/**
 * Tipos de pasos de una lección y la lógica para calificarlos.
 * Este módulo lo usan tanto el navegador (respuesta inmediata) como el servidor
 * (que vuelve a calificar antes de otorgar XP).
 */

export type Media = { src: string; alt: string; caption?: string }
export type CodeBlock = { lang: string; text: string }

export type ConceptStep = {
  kind: 'concept'
  title: string
  /** Texto con formato ligero: **negrita**, `código`, párrafos separados por línea en blanco, viñetas con "- " y listas numeradas con "1. ". */
  body: string
  image?: Media
  code?: CodeBlock
  tip?: string
}

export type ChoiceStep = {
  kind: 'choice'
  prompt: string
  code?: CodeBlock
  image?: Media
  options: string[]
  /** Índice de la opción correcta dentro de `options`. */
  answer: number
  explain: string
}

export type TrueFalseStep = {
  kind: 'truefalse'
  statement: string
  answer: boolean
  explain: string
}

export type FillStep = {
  kind: 'fill'
  prompt: string
  /** Texto con huecos marcados como ___ (tres guiones bajos). */
  text: string
  /** Palabra correcta para cada hueco, en orden. */
  answers: string[]
  /** Palabras de relleno que se mezclan con las correctas. */
  distractors: string[]
  /** Muestra el texto como código (monoespaciado). */
  code?: boolean
  explain: string
}

export type OrderStep = {
  kind: 'order'
  prompt: string
  /** Elementos en el orden correcto (en pantalla se muestran mezclados). */
  items: string[]
  explain: string
}

export type MatchStep = {
  kind: 'match'
  prompt: string
  /** Pares [término, definición]. */
  pairs: [string, string][]
  explain: string
}

export type ExerciseStep = ChoiceStep | TrueFalseStep | FillStep | OrderStep | MatchStep
export type StepData = ConceptStep | ExerciseStep
export type StepKind = StepData['kind']

export type ChoiceAnswer = number
export type TrueFalseAnswer = boolean
export type FillAnswer = string[]
export type OrderAnswer = string[]
/** En "emparejar" los pares incorrectos se rechazan al momento; se guarda cuántos errores hubo. */
export type MatchAnswer = { mistakes: number }
export type Answer = ChoiceAnswer | TrueFalseAnswer | FillAnswer | OrderAnswer | MatchAnswer

export const BLANK = '___'

export const KIND_LABEL: Record<ExerciseStep['kind'], string> = {
  choice: 'Elige la respuesta correcta',
  truefalse: '¿Verdadero o falso?',
  fill: 'Completa los espacios',
  order: 'Ordena los pasos',
  match: 'Une cada pareja',
}

export function isExercise(step: StepData): step is ExerciseStep {
  return step.kind !== 'concept'
}

export function countBlanks(text: string) {
  return text.split(BLANK).length - 1
}

const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()

/** Máximo de errores permitidos en "emparejar" para contarlo como correcto. */
export const MATCH_MAX_MISTAKES = 1

export function gradeStep(step: ExerciseStep, answer: unknown): boolean {
  switch (step.kind) {
    case 'choice':
      return typeof answer === 'number' && answer === step.answer
    case 'truefalse':
      return typeof answer === 'boolean' && answer === step.answer
    case 'fill':
      return (
        Array.isArray(answer) &&
        answer.length === step.answers.length &&
        answer.every((a, i) => typeof a === 'string' && norm(a) === norm(step.answers[i] ?? ''))
      )
    case 'order':
      return (
        Array.isArray(answer) &&
        answer.length === step.items.length &&
        answer.every((a, i) => a === step.items[i])
      )
    case 'match': {
      const m = (answer as MatchAnswer | null)?.mistakes
      return typeof m === 'number' && Number.isInteger(m) && m >= 0 && m <= MATCH_MAX_MISTAKES
    }
  }
}

/** Texto de la respuesta correcta para mostrarlo cuando el usuario se equivoca. */
export function correctAnswerText(step: ExerciseStep): string {
  switch (step.kind) {
    case 'choice':
      return step.options[step.answer] ?? ''
    case 'truefalse':
      return step.answer ? 'Verdadero' : 'Falso'
    case 'fill': {
      let i = 0
      return step.text.replace(/___/g, () => step.answers[i++] ?? '')
    }
    case 'order':
      return step.items.map((it, i) => `${i + 1}. ${it}`).join('\n')
    case 'match':
      return step.pairs.map(([a, b]) => `${a} → ${b}`).join('\n')
  }
}

/** Revisa que un paso esté bien construido. Devuelve la lista de problemas (vacía si está bien). */
export function validateStep(step: StepData): string[] {
  const errors: string[] = []
  switch (step.kind) {
    case 'concept':
      if (!step.title.trim()) errors.push('concepto sin título')
      if (!step.body.trim()) errors.push('concepto sin texto')
      break
    case 'choice':
      if (step.options.length < 2) errors.push('opción múltiple con menos de 2 opciones')
      if (!Number.isInteger(step.answer) || step.answer < 0 || step.answer >= step.options.length)
        errors.push('índice de respuesta fuera de rango')
      if (new Set(step.options).size !== step.options.length) errors.push('opciones repetidas')
      break
    case 'truefalse':
      if (!step.statement.trim()) errors.push('afirmación vacía')
      break
    case 'fill': {
      const blanks = countBlanks(step.text)
      if (blanks === 0) errors.push('texto sin huecos ___')
      if (blanks !== step.answers.length) errors.push(`hay ${blanks} huecos pero ${step.answers.length} respuestas`)
      const answers = step.answers.map(norm)
      const distractors = step.distractors.map(norm)
      if (distractors.some((d) => answers.includes(d))) errors.push('un distractor es igual a una respuesta')
      if (new Set(distractors).size !== distractors.length) errors.push('distractores repetidos')
      if (step.answers.some((a) => !a.trim())) errors.push('respuesta vacía')
      break
    }
    case 'order':
      if (step.items.length < 3) errors.push('ordenar necesita al menos 3 elementos')
      if (new Set(step.items).size !== step.items.length) errors.push('elementos repetidos')
      break
    case 'match': {
      if (step.pairs.length < 3) errors.push('emparejar necesita al menos 3 pares')
      const lefts = step.pairs.map((p) => p[0])
      const rights = step.pairs.map((p) => p[1])
      if (new Set(lefts).size !== lefts.length || new Set(rights).size !== rights.length)
        errors.push('pares repetidos')
      break
    }
  }
  if (isExercise(step) && !step.explain.trim()) errors.push('ejercicio sin explicación')
  return errors
}

/** Mezcla un arreglo (Fisher–Yates). Acepta un generador aleatorio para poder probarlo. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j] as T, a[i] as T]
  }
  return a
}

/** Mezcla asegurando que el resultado no quede igual al orden original (si es posible). */
export function shuffleNotIdentity<T>(items: readonly T[], random: () => number = Math.random): T[] {
  if (items.length < 2) return [...items]
  for (let tries = 0; tries < 10; tries++) {
    const s = shuffle(items, random)
    if (s.some((v, i) => v !== items[i])) return s
  }
  return [...items.slice(1), items[0] as T]
}
