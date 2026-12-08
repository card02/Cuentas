import { adminRoute, json, readJson } from '@/server/http'
import { saveSteps, stepsSchema } from '@/server/services/admin'

/** PUT /api/admin/lessons/:id/steps — guarda todos los pasos de la lección, en orden. */
export const PUT = adminRoute<{ id: string }>(async (req, { params }) => {
  const { id } = await params
  const input = await readJson(req, stepsSchema)
  return json(await saveSteps(id, input))
})
