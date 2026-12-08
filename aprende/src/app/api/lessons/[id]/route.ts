import { HttpError } from '@/server/errors'
import { authedRoute, json } from '@/server/http'
import { getLessonForPlay } from '@/server/services/content'

/** GET /api/lessons/:id — lección con sus pasos (conceptos y ejercicios). */
export const GET = authedRoute<{ id: string }>(async (_req, { user, params }) => {
  const { id } = await params
  const lesson = await getLessonForPlay(id, user.id)
  if (!lesson) throw new HttpError(404, 'Lección no encontrada')
  return json(lesson)
})
