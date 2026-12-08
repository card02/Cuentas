import { completeReviewSchema } from '@/lib/validation'
import { authedRoute, json, readJson } from '@/server/http'
import { completeReview } from '@/server/services/review'

/** POST /api/review/complete — califica la sesión de repaso, reprograma los ejercicios y da XP. */
export const POST = authedRoute(async (req, { user }) => {
  const input = await readJson(req, completeReviewSchema)
  return json(await completeReview(user, input))
})
