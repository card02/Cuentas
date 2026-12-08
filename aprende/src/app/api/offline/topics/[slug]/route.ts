import { HttpError } from '@/server/errors'
import { authedRoute, json } from '@/server/http'
import { getTopicForOffline } from '@/server/services/content'

/** GET /api/offline/topics/:slug — el tema con todas sus lecciones, para descargarlo. */
export const GET = authedRoute<{ slug: string }>(async (_req, { user, params }) => {
  const { slug } = await params
  const data = await getTopicForOffline(slug, user.id)
  if (!data) throw new HttpError(404, 'Tema no encontrado')
  return json(data, { headers: { 'Cache-Control': 'private, no-store' } })
})
