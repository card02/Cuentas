import { HttpError } from '@/server/errors'
import { authedRoute, json } from '@/server/http'
import { getTopicPath } from '@/server/services/content'

/** GET /api/topics/:slug — tema con sus lecciones y el estado de cada una. */
export const GET = authedRoute<{ slug: string }>(async (_req, { user, params }) => {
  const { slug } = await params
  const path = await getTopicPath(slug, user.id)
  if (!path) throw new HttpError(404, 'Tema no encontrado')
  return json(path)
})
