import { authedRoute, json } from '@/server/http'
import { getReviewSession, getReviewSummary } from '@/server/services/review'

/** GET /api/review[?extra=1] — ejercicios para repasar (con extra=1, aunque no haya pendientes). */
export const GET = authedRoute(async (req, { user }) => {
  const extra = req.nextUrl.searchParams.get('extra') === '1'
  const [summary, session] = await Promise.all([getReviewSummary(user.id), getReviewSession(user.id, { extra })])
  return json({ summary, ...session })
})
