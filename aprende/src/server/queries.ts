import 'server-only'
import { cache } from 'react'
import { getStats } from './services/progress'

/** Versión con caché por petición: el layout y la página comparten la misma consulta. */
export const getStatsFor = cache((userId: string, timezone: string, dailyGoalXp: number) =>
  getStats(userId, { timezone, dailyGoalXp }),
)
