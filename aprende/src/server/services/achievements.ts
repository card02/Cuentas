import { and, eq, gt, sql } from 'drizzle-orm'
import { LAB_CHALLENGES } from '@content/lab/challenges'
import { ACHIEVEMENTS, type AchievementMetrics, type AchievementView, achievementProgress } from '@/lib/achievements'
import { getDb } from '../db/client'
import { labSolutions, lessonAttempts, reviewSessions, userAchievements } from '../db/schema'
import { type Stats, getStats, getTopicProgress } from './stats'

type UserPrefs = { id: string; timezone: string; dailyGoalXp: number }

export async function getAchievementMetrics(user: UserPrefs, stats?: Stats): Promise<AchievementMetrics> {
  const db = await getDb()
  const [s, topicRows, [perfect], [lab], [reviews]] = await Promise.all([
    stats ?? getStats(user.id, user),
    getTopicProgress(user.id),
    db
      .select({ n: sql<number>`count(distinct ${lessonAttempts.lessonId})`.mapWith(Number) })
      .from(lessonAttempts)
      .where(and(eq(lessonAttempts.userId, user.id), gt(lessonAttempts.total, 0), eq(lessonAttempts.correct, lessonAttempts.total))),
    db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(labSolutions).where(eq(labSolutions.userId, user.id)),
    db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(reviewSessions).where(eq(reviewSessions.userId, user.id)),
  ])
  const withLessons = topicRows.filter((t) => t.total > 0)
  return {
    lessonsCompleted: s.lessonsCompleted,
    perfectLessons: perfect?.n ?? 0,
    bestStreak: s.streak.best,
    topicsCompleted: withLessons.filter((t) => t.done >= t.total).length,
    totalTopics: withLessons.length,
    totalXp: s.totalXp,
    level: s.level.level,
    labSolved: lab?.n ?? 0,
    labTotal: LAB_CHALLENGES.length,
    reviewSessions: reviews?.n ?? 0,
  }
}

function toView(def: (typeof ACHIEVEMENTS)[number], m: AchievementMetrics, unlockedAt: Date | null): AchievementView {
  const p = achievementProgress(def, m)
  return {
    id: def.id,
    title: def.title,
    description: def.description,
    icon: def.icon,
    color: def.color,
    current: unlockedAt ? p.goal : p.current,
    goal: p.goal,
    unlockedAt: unlockedAt?.toISOString() ?? null,
  }
}

/**
 * Revisa las métricas y guarda los logros recién alcanzados. Es idempotente:
 * devuelve solo los que se desbloquearon en esta llamada.
 */
export async function evaluateAchievements(user: UserPrefs, stats?: Stats): Promise<AchievementView[]> {
  const db = await getDb()
  const [metrics, have] = await Promise.all([
    getAchievementMetrics(user, stats),
    db.select({ id: userAchievements.achievementId }).from(userAchievements).where(eq(userAchievements.userId, user.id)),
  ])
  const owned = new Set(have.map((r) => r.id))
  const reached = ACHIEVEMENTS.filter((a) => !owned.has(a.id) && achievementProgress(a, metrics).reached)
  if (reached.length === 0) return []
  const inserted = await db
    .insert(userAchievements)
    .values(reached.map((a) => ({ userId: user.id, achievementId: a.id })))
    .onConflictDoNothing()
    .returning({ id: userAchievements.achievementId, unlockedAt: userAchievements.unlockedAt })
  const byId = new Map(inserted.map((r) => [r.id, r.unlockedAt]))
  return reached.filter((a) => byId.has(a.id)).map((a) => toView(a, metrics, byId.get(a.id)!))
}

/** Todos los logros con su avance (para el perfil). */
export async function listAchievements(user: UserPrefs): Promise<AchievementView[]> {
  await evaluateAchievements(user)
  const db = await getDb()
  const [metrics, rows] = await Promise.all([
    getAchievementMetrics(user),
    db
      .select({ id: userAchievements.achievementId, unlockedAt: userAchievements.unlockedAt })
      .from(userAchievements)
      .where(eq(userAchievements.userId, user.id)),
  ])
  const unlocked = new Map(rows.map((r) => [r.id, r.unlockedAt]))
  return ACHIEVEMENTS.map((a) => toView(a, metrics, unlocked.get(a.id) ?? null))
}
