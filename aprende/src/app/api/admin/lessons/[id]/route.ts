import { adminRoute, json, readJson } from '@/server/http'
import { deleteLesson, lessonPatchSchema, updateLesson } from '@/server/services/admin'

/** PATCH /api/admin/lessons/:id — título, resumen, XP, minutos o publicar / pasar a borrador. */
export const PATCH = adminRoute<{ id: string }>(async (req, { params }) => {
  const { id } = await params
  const input = await readJson(req, lessonPatchSchema)
  return json(await updateLesson(id, input))
})

/** DELETE /api/admin/lessons/:id — borra una lección creada en el editor que nadie ha practicado. */
export const DELETE = adminRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params
  await deleteLesson(id)
  return json({ ok: true })
})
