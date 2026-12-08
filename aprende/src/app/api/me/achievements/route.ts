import { authedRoute, json } from '@/server/http'
import { listAchievements } from '@/server/services/achievements'

/** GET /api/me/achievements — todos los logros con su avance. */
export const GET = authedRoute(async (_req, { user }) => json({ achievements: await listAchievements(user) }))
