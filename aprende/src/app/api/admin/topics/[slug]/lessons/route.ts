import { adminRoute, json, readJson } from '@/server/http'
import { createLesson, newLessonSchema } from '@/server/services/admin'

/** POST /api/admin/topics/:slug/lessons — crea una lección (nace como borrador). */
export const POST = adminRoute<{ slug: string }>(async (req, { params }) => {
  const { slug } = await params
  const input = await readJson(req, newLessonSchema)
  return json(await createLesson(slug, input), { status: 201 })
})
