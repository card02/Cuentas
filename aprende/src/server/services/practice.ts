import type { AchievementView } from '@/lib/achievements'
import { evaluateAchievements } from './achievements'
import { type Stats, getStats } from './stats'

export type UserPrefs = { id: string; timezone: string; dailyGoalXp: number }

/** Lo que cambió después de practicar: nuevo resumen, celebraciones y logros. */
export type PracticeOutcome = {
  stats: Stats
  leveledUp: boolean
  goalJustReached: boolean
  streakExtended: boolean
  newAchievements: AchievementView[]
}

export async function practiceOutcome(user: UserPrefs, before: Stats): Promise<PracticeOutcome> {
  const stats = await getStats(user.id, user)
  const newAchievements = await evaluateAchievements(user, stats)
  return {
    stats,
    leveledUp: stats.level.level > before.level.level,
    goalJustReached: stats.today.reached && !before.today.reached,
    streakExtended: stats.streak.activeToday && !before.streak.activeToday,
    newAchievements,
  }
}
