import { authedRoute, json } from '@/server/http'
import { getCatalog, getContinueLesson } from '@/server/services/content'

/** GET /api/catalog — áreas y temas con el avance del usuario. */
export const GET = authedRoute(async (_req, { user }) =>
  json({ areas: await getCatalog(user.id), continue: await getContinueLesson(user.id) }),
)
