import { authedRoute, json, readJson } from '@/server/http'
import { completeLesson } from '@/server/services/progress'
import { completeLessonSchema } from '@/lib/validation'

/** POST /api/lessons/:id/complete — registra la lección terminada y devuelve XP, racha y nivel. */
export const POST = authedRoute<{ id: string }>(async (req, { user, params }) => {
  const { id } = await params
  const input = await readJson(req, completeLessonSchema)
  return json(await completeLesson(user, id, input))
})
