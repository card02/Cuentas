import { adminRoute, json } from '@/server/http'
import { deleteMedia } from '@/server/services/admin'

/** DELETE /api/admin/media/:id — borra una imagen que ninguna lección usa. */
export const DELETE = adminRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params
  await deleteMedia(id)
  return json({ ok: true })
})
