import { and, asc, eq, inArray, lte, sql } from 'drizzle-orm'
import { accuracyPct } from '@/lib/progress'
import { REVIEW_SESSION_SIZE, nextReview, reviewXp } from '@/lib/review'
import { gradeStep, isExercise, type ExerciseStep, type StepData } from '@/lib/steps'
import { type Db, getDb } from '../db/client'
import { lessonSteps, lessons, reviewSessions, stepReviews, topics } from '../db/schema'
import { HttpError } from '../errors'
import { type PracticeOutcome, type UserPrefs, practiceOutcome } from './practice'
import { getStats } from './stats'

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

/** Actualiza la caja de repaso de cada ejercicio respondido (al primer intento). */
export async function recordStepResults(
  db: Db | Tx,
  userId: string,
  items: { stepId: string; lessonId: string; ok: boolean }[],
  now = new Date(),
) {
  if (items.length === 0) return
  const existing = await db
    .select({ stepId: stepReviews.stepId, box: stepReviews.box })
    .from(stepReviews)
    .where(and(eq(stepReviews.userId, userId), inArray(stepReviews.stepId, items.map((i) => i.stepId))))
  const boxes = new Map(existing.map((r) => [r.stepId, r.box]))
  const rows = items.map((i) => {
    const { box, dueAt } = nextReview(boxes.get(i.stepId) ?? null, i.ok, now)
    return {
      userId,
      stepId: i.stepId,
      lessonId: i.lessonId,
      box,
      dueAt,
      correctCount: i.ok ? 1 : 0,
      wrongCount: i.ok ? 0 : 1,
      lastSeenAt: now,
    }
  })
  await db
    .insert(stepReviews)
    .values(rows)
    .onConflictDoUpdate({
      target: [stepReviews.userId, stepReviews.stepId],
      set: {
        box: sql`excluded.box`,
        dueAt: sql`excluded.due_at`,
        lessonId: sql`excluded.lesson_id`,
        correctCount: sql`${stepReviews.correctCount} + excluded.correct_count`,
        wrongCount: sql`${stepReviews.wrongCount} + excluded.wrong_count`,
        lastSeenAt: sql`excluded.last_seen_at`,
      },
    })
}

/** Cuántos ejercicios tocan hoy y cuántos son errores recientes. */
export async function getReviewSummary(userId: string) {
  const db = await getDb()
  const now = new Date()
  const [row] = await db
    .select({
      total: sql<number>`count(*)`.mapWith(Number),
      due: sql<number>`count(*) filter (where ${stepReviews.dueAt} <= ${now})`.mapWith(Number),
      mistakes: sql<number>`count(*) filter (where ${stepReviews.box} = 0)`.mapWith(Number),
    })
    .from(stepReviews)
    .innerJoin(lessonSteps, eq(lessonSteps.id, stepReviews.stepId))
    .innerJoin(lessons, eq(lessons.id, lessonSteps.lessonId))
    .innerJoin(topics, eq(topics.slug, lessons.topicSlug))
    .where(and(eq(stepReviews.userId, userId), eq(lessons.published, true), eq(topics.published, true)))
  return { total: row?.total ?? 0, due: row?.due ?? 0, mistakes: row?.mistakes ?? 0 }
}

export type ReviewStep = {
  id: string
  data: ExerciseStep
  lesson: { id: string; title: string }
  topic: { slug: string; title: string; color: string }
}

/**
 * Ejercicios para una sesión de repaso: primero los fallados y los que ya tocan.
 * Si no hay pendientes y se pide practicar de todos modos, toma los que hace más tiempo no se ven.
 */
export async function getReviewSession(userId: string, opts: { extra?: boolean } = {}) {
  const db = await getDb()
  const base = db
    .select({
      id: lessonSteps.id,
      data: lessonSteps.data,
      lessonId: lessons.id,
      lessonTitle: lessons.title,
      topicSlug: topics.slug,
      topicTitle: topics.title,
      topicColor: topics.color,
    })
    .from(stepReviews)
    .innerJoin(lessonSteps, eq(lessonSteps.id, stepReviews.stepId))
    .innerJoin(lessons, eq(lessons.id, lessonSteps.lessonId))
    .innerJoin(topics, eq(topics.slug, lessons.topicSlug))
  // Solo ejercicios de lecciones y temas publicados (los borradores del editor no se repasan).
  const visible = and(eq(lessons.published, true), eq(topics.published, true))
  const now = new Date()
  let rows = await base
    .where(and(eq(stepReviews.userId, userId), lte(stepReviews.dueAt, now), visible))
    .orderBy(asc(stepReviews.box), asc(stepReviews.dueAt))
    .limit(REVIEW_SESSION_SIZE)
  let mode: 'due' | 'extra' = 'due'
  if (rows.length === 0 && opts.extra) {
    mode = 'extra'
    rows = await base
      .where(and(eq(stepReviews.userId, userId), visible))
      .orderBy(asc(stepReviews.lastSeenAt))
      .limit(REVIEW_SESSION_SIZE)
  }
  const steps: ReviewStep[] = rows
    .filter((r) => isExercise(r.data as StepData))
    .map((r) => ({
      id: r.id,
      data: r.data as ExerciseStep,
      lesson: { id: r.lessonId, title: r.lessonTitle },
      topic: { slug: r.topicSlug, title: r.topicTitle, color: r.topicColor },
    }))
  return { mode, steps }
}

export type ReviewResult = PracticeOutcome & {
  kind: 'review'
  xp: number
  correct: number
  total: number
  accuracy: number
  results: Record<string, boolean>
}

/** Califica una sesión de repaso en el servidor, actualiza las cajas y da XP. */
export async function completeReview(
  user: UserPrefs,
  input: { answers: Record<string, unknown>; durationSec: number },
): Promise<ReviewResult> {
  const db = await getDb()
  const ids = Object.keys(input.answers).slice(0, REVIEW_SESSION_SIZE * 2)
  if (ids.length === 0) throw new HttpError(400, 'No hay respuestas para calificar')
  // Solo cuentan ejercicios que la persona ya había visto (están en su lista de repaso).
  const steps = await db
    .select({ id: lessonSteps.id, lessonId: lessonSteps.lessonId, data: lessonSteps.data })
    .from(stepReviews)
    .innerJoin(lessonSteps, eq(lessonSteps.id, stepReviews.stepId))
    .where(and(eq(stepReviews.userId, user.id), inArray(stepReviews.stepId, ids)))
  const graded = steps.flatMap((s) => {
    const data = s.data as StepData
    return isExercise(data) ? [{ stepId: s.id, lessonId: s.lessonId, ok: gradeStep(data, input.answers[s.id]) }] : []
  })
  if (graded.length === 0) throw new HttpError(400, 'Esos ejercicios no están en tu repaso')

  const correct = graded.filter((g) => g.ok).length
  const total = graded.length
  const xp = reviewXp(correct, total)
  const before = await getStats(user.id, user)
  await db.transaction(async (tx) => {
    await recordStepResults(tx, user.id, graded)
    await tx.insert(reviewSessions).values({ userId: user.id, correct, total, xp, durationSec: input.durationSec })
  })
  const outcome = await practiceOutcome(user, before)
  return {
    kind: 'review',
    xp,
    correct,
    total,
    accuracy: accuracyPct(correct, total),
    results: Object.fromEntries(graded.map((g) => [g.stepId, g.ok])),
    ...outcome,
  }
}
