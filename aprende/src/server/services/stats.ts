import { and, asc, eq, sql } from 'drizzle-orm'
import { computeStreak, lastDays, levelInfo, localDate } from '@/lib/progress'
import { type Db, getDb } from '../db/client'
import { labSolutions, lessonAttempts, lessonProgress, lessons, reviewSessions, topics } from '../db/schema'

/** Actividad que da XP: lecciones, sesiones de repaso y retos del laboratorio. */
function xpEvents(db: Db, userId: string) {
  return db
    .select({ xp: lessonAttempts.xp, at: lessonAttempts.createdAt })
    .from(lessonAttempts)
    .where(eq(lessonAttempts.userId, userId))
    .unionAll(db.select({ xp: reviewSessions.xp, at: reviewSessions.createdAt }).from(reviewSessions).where(eq(reviewSessions.userId, userId)))
    .unionAll(db.select({ xp: labSolutions.xp, at: labSolutions.solvedAt }).from(labSolutions).where(eq(labSolutions.userId, userId)))
}

/** Resumen del usuario: XP, nivel, racha, meta diaria y actividad de la semana. */
export async function getStats(userId: string, opts: { timezone: string; dailyGoalXp: number }) {
  const db = await getDb()
  const [events, [attempts], [lessonsDone]] = await Promise.all([
    xpEvents(db, userId),
    db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(lessonAttempts).where(eq(lessonAttempts.userId, userId)),
    db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(lessonProgress).where(eq(lessonProgress.userId, userId)),
  ])

  const today = localDate(new Date(), opts.timezone)
  const xpByDate = new Map<string, number>()
  let totalXp = 0
  for (const e of events) {
    totalXp += e.xp
    const d = localDate(new Date(e.at), opts.timezone)
    xpByDate.set(d, (xpByDate.get(d) ?? 0) + e.xp)
  }
  const todayXp = xpByDate.get(today) ?? 0
  return {
    totalXp,
    attempts: attempts?.n ?? 0,
    lessonsCompleted: lessonsDone?.n ?? 0,
    level: levelInfo(totalXp),
    streak: computeStreak([...xpByDate.keys()].sort(), today),
    today: { date: today, xp: todayXp, goal: opts.dailyGoalXp, reached: todayXp >= opts.dailyGoalXp },
    week: lastDays(xpByDate, today, 7),
  }
}

export type Stats = Awaited<ReturnType<typeof getStats>>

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
    .leftJoin(lessons, and(eq(lessons.topicSlug, topics.slug), eq(lessons.published, true)))
    .leftJoin(lessonProgress, and(eq(lessonProgress.lessonId, lessons.id), eq(lessonProgress.userId, userId)))
    .where(eq(topics.published, true))
    .groupBy(topics.slug, topics.title, topics.icon, topics.color, topics.sort)
    .orderBy(asc(topics.sort))
  return rows
}
