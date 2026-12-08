import { and, asc, eq, gte, sql } from 'drizzle-orm'
import { accuracyPct, computeStreak, lastDays, lessonXp, levelInfo, localDate } from '@/lib/progress'
import { gradeStep, isExercise, type StepData } from '@/lib/steps'
import { getDb } from '../db/client'
import { lessonAttempts, lessonProgress, lessonSteps, lessons, topics } from '../db/schema'
import { HttpError } from '../errors'
import { getTopicPath } from './content'

const DAY = 24 * 60 * 60 * 1000

/** Resumen del usuario: XP, nivel, racha, meta diaria y actividad de la semana. */
export async function getStats(userId: string, opts: { timezone: string; dailyGoalXp: number }) {
  const db = await getDb()
  const [[totals], [lessonsDone], recent] = await Promise.all([
    db
      .select({ xp: sql<number>`coalesce(sum(${lessonAttempts.xp}), 0)`.mapWith(Number), attempts: sql<number>`count(*)`.mapWith(Number) })
      .from(lessonAttempts)
      .where(eq(lessonAttempts.userId, userId)),
    db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(lessonProgress).where(eq(lessonProgress.userId, userId)),
    db
      .select({ xp: lessonAttempts.xp, createdAt: lessonAttempts.createdAt })
      .from(lessonAttempts)
      .where(and(eq(lessonAttempts.userId, userId), gte(lessonAttempts.createdAt, new Date(Date.now() - 400 * DAY))))
      .orderBy(asc(lessonAttempts.createdAt)),
  ])

  const today = localDate(new Date(), opts.timezone)
  const xpByDate = new Map<string, number>()
  for (const a of recent) {
    const d = localDate(a.createdAt, opts.timezone)
    xpByDate.set(d, (xpByDate.get(d) ?? 0) + a.xp)
  }
  const totalXp = totals?.xp ?? 0
  const todayXp = xpByDate.get(today) ?? 0
  return {
    totalXp,
    attempts: totals?.attempts ?? 0,
    lessonsCompleted: lessonsDone?.n ?? 0,
    level: levelInfo(totalXp),
    streak: computeStreak(xpByDate.keys(), today),
    today: { date: today, xp: todayXp, goal: opts.dailyGoalXp, reached: todayXp >= opts.dailyGoalXp },
    week: lastDays(xpByDate, today, 7),
  }
}

export type Stats = Awaited<ReturnType<typeof getStats>>

/**
 * Registra una lección terminada. El servidor vuelve a calificar las respuestas
 * (las del primer intento de cada ejercicio) y calcula el XP.
 */
export async function completeLesson(
  user: { id: string; timezone: string; dailyGoalXp: number },
  lessonId: string,
  input: { answers: Record<string, unknown>; durationSec: number },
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

  await db.transaction(async (tx) => {
    await tx.insert(lessonAttempts).values({
      userId: user.id,
      lessonId,
      correct,
      total,
      xp,
      durationSec: input.durationSec,
      answers: input.answers,
    })
    await tx
      .insert(lessonProgress)
      .values({ userId: user.id, lessonId, completions: 1, bestAccuracy: accuracy })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonId],
        set: {
          completions: sql`${lessonProgress.completions} + 1`,
          bestAccuracy: sql`greatest(${lessonProgress.bestAccuracy}, ${accuracy})`,
          lastCompletedAt: new Date(),
        },
      })
  })

  const stats = await getStats(user.id, user)
  const next = path.lessons[idx + 1] ?? null
  const [topic] = await db.select({ title: topics.title }).from(topics).where(eq(topics.slug, lesson.topicSlug))
  return {
    xp,
    correct,
    total,
    accuracy,
    firstTime,
    results,
    stats,
    leveledUp: stats.level.level > before.level.level,
    goalJustReached: stats.today.reached && !before.today.reached,
    streakExtended: stats.streak.activeToday && !before.streak.activeToday,
    topicCompleted: firstTime && !next && path.lessons.every((l, i) => i === idx || l.status === 'completed'),
    topic: { slug: lesson.topicSlug, title: topic?.title ?? '' },
    nextLesson: next ? { id: next.id, title: next.title } : null,
  }
}

export type CompletionResult = Awaited<ReturnType<typeof completeLesson>>

/** Avance por tema (para el perfil). */
export async function getTopicProgress(userId: string) {
  const db = await getDb()
  const rows = await db
    .select({
      slug: topics.slug,
      title: topics.title,
      icon: topics.icon,
      color: topics.color,
      total: sql<number>`count(${lessons.id})`.mapWith(Number),
      done: sql<number>`count(${lessonProgress.lessonId})`.mapWith(Number),
    })
    .from(topics)
    .leftJoin(lessons, eq(lessons.topicSlug, topics.slug))
    .leftJoin(lessonProgress, and(eq(lessonProgress.lessonId, lessons.id), eq(lessonProgress.userId, userId)))
    .where(eq(topics.published, true))
    .groupBy(topics.slug, topics.title, topics.icon, topics.color, topics.sort)
    .orderBy(asc(topics.sort))
  return rows
}
