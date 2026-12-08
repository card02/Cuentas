import { adminRoute, json, readJson } from '@/server/http'
import { createTopic, listTopicsAdmin, newTopicSchema } from '@/server/services/admin'

/** GET /api/admin/topics — todos los temas (también los ocultos). */
export const GET = adminRoute(async () => json(await listTopicsAdmin()))

/** POST /api/admin/topics — crea un tema. */
export const POST = adminRoute(async (req) => {
  const input = await readJson(req, newTopicSchema)
  return json(await createTopic(input), { status: 201 })
})
