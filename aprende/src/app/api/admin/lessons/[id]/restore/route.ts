import { adminRoute, json } from '@/server/http'
import { restoreLesson } from '@/server/services/admin'

/** POST /api/admin/lessons/:id/restore — vuelve a la versión de la lección que está en el código. */
export const POST = adminRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params
  await restoreLesson(id)
  return json({ ok: true })
})
