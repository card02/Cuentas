import { authedRoute, json } from '@/server/http'
import { getStats, getTopicProgress } from '@/server/services/progress'

/** GET /api/me/stats — XP, nivel, racha, meta diaria y avance por tema. */
export const GET = authedRoute(async (_req, { user }) =>
  json({ stats: await getStats(user.id, user), topics: await getTopicProgress(user.id) }),
)
