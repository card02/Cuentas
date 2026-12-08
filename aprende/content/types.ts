import type { StepData } from '../src/lib/steps'

export type AreaContent = {
  slug: string
  title: string
  description: string
}

export type LessonContent = {
  /** Identificador corto dentro del tema (no cambiarlo después: el progreso se guarda con él). */
  slug: string
  title: string
  summary: string
  /** XP base de la lección (por defecto 10). */
  xp?: number
  /** Minutos estimados (por defecto 5). */
  minutes?: number
  steps: StepData[]
}

export type TopicContent = {
  slug: string
  area: string
  title: string
  tagline: string
  description: string
  /** Nombre de un icono de lucide-react registrado en src/components/topic-icon.tsx. */
  icon: string
  /** Color del tema en formato hex. */
  color: string
  lessons: LessonContent[]
}

export const lessonId = (topic: string, lesson: string) => `${topic}.${lesson}`
export const stepId = (lessonIdValue: string, index: number) => `${lessonIdValue}#${index + 1}`
