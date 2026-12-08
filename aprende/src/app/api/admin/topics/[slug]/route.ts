import { adminRoute, json, readJson } from '@/server/http'
import { topicSchema, updateTopic } from '@/server/services/admin'

/** PATCH /api/admin/topics/:slug — cambia los datos de un tema (o lo oculta). */
export const PATCH = adminRoute<{ slug: string }>(async (req, { params }) => {
  const { slug } = await params
  const input = await readJson(req, topicSchema)
  return json(await updateTopic(slug, input))
})
