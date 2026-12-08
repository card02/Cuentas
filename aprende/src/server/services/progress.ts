import { asc, eq, sql } from 'drizzle-orm'
import { accuracyPct, lessonXp } from '@/lib/progress'
import { gradeStep, isExercise, type StepData } from '@/lib/steps'
import { getDb } from '../db/client'
import { lessonAttempts, lessonProgress, lessonSteps, lessons, topics } from '../db/schema'
import { HttpError } from '../errors'
import { getTopicPath } from './content'
import { type UserPrefs, practiceOutcome } from './practice'
import { recordStepResults } from './review'
import { getStats } from './stats'

export { getStats, getTopicProgress, type Stats } from './stats'

/**
 * Registra una lección terminada. El servidor vuelve a calificar las respuestas
 * (las del primer intento de cada ejercicio) y calcula el XP.
 */
export async function completeLesson(
  user: UserPrefs,
  lessonId: string,
  input: { answers: Record<string, unknown>; durationSec: number; completedAt?: string },
) {
  const db = await getDb()
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId))
  if (!lesson) throw new HttpError(404, 'Lección no encontrada')

  const path = await getTopicPath(lesson.topicSlug, user.id)
  const idx = path?.lessons.findIndex((l) => l.id === lessonId) ?? -1
  const entry = path?.lessons[idx]
  if (!path || !entry) throw new HttpError(404, 'Lección no encontrada')
  if (entry.status === 'locked') throw new HttpError(403, 'Primero termina las lecciones anteriores de este tema')

  const steps = await db
    .select({ id: lessonSteps.id, data: lessonSteps.data })
    .from(lessonSteps)
    .where(eq(lessonSteps.lessonId, lessonId))
    .orderBy(asc(lessonSteps.sort))

  const results: Record<string, boolean> = {}
  let total = 0
  let correct = 0
  for (const s of steps) {
    const data = s.data as StepData
    if (!isExercise(data)) continue
    total++
    const ok = gradeStep(data, input.answers[s.id])
    results[s.id] = ok
    if (ok) correct++
  }

  const accuracy = accuracyPct(correct, total)
  const xp = lessonXp(lesson.xp, correct, total)
  const firstTime = entry.status !== 'completed'
  const before = await getStats(user.id, user)

  const at = practicedAt(input.completedAt)
  await db.transaction(async (tx) => {
    await tx.insert(lessonAttempts).values({
      userId: user.id,
      lessonId,
      correct,
      total,
      xp,
      durationSec: input.durationSec,
      answers: input.answers,
      createdAt: at,
    })
    await tx
      .insert(lessonProgress)
      .values({ userId: user.id, lessonId, completions: 1, bestAccuracy: accuracy, lastCompletedAt: at })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonId],
        set: {
          completions: sql`${lessonProgress.completions} + 1`,
          bestAccuracy: sql`greatest(${lessonProgress.bestAccuracy}, ${accuracy})`,
          lastCompletedAt: at,
        },
      })
    await recordStepResults(
      tx,
      user.id,
      Object.entries(results).map(([stepId, ok]) => ({ stepId, lessonId, ok })),
    )
  })

  const outcome = await practiceOutcome(user, before)
  const next = path.lessons[idx + 1] ?? null
  const [topic] = await db.select({ title: topics.title }).from(topics).where(eq(topics.slug, lesson.topicSlug))
  return {
    kind: 'lesson' as const,
    ...outcome,
    xp,
    correct,
    total,
    accuracy,
    firstTime,
    results,
    topicCompleted: firstTime && !next && path.lessons.every((l, i) => i === idx || l.status === 'completed'),
    topic: { slug: lesson.topicSlug, title: topic?.title ?? '' },
    nextLesson: next ? { id: next.id, title: next.title } : null,
  }
}

export type CompletionResult = Awaited<ReturnType<typeof completeLesson>>

/** Días hacia atrás que se aceptan para una lección hecha sin conexión. */
export const OFFLINE_GRACE_DAYS = 3

/**
 * Momento en que se practicó: ahora, o el que manda la app si la lección se hizo sin conexión
 * (así cuenta para la racha de ese día). No se aceptan fechas futuras ni muy viejas.
 */
export function practicedAt(completedAt: string | undefined, now = new Date()) {
  if (!completedAt) return now
  const t = new Date(completedAt).getTime()
  if (Number.isNaN(t)) return now
  const min = now.getTime() - OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000
  return new Date(Math.min(now.getTime(), Math.max(min, t)))
}

