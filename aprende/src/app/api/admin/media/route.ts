import { HttpError } from '@/server/errors'
import { adminRoute, json } from '@/server/http'
import { MEDIA_MAX_BYTES, listMedia, uploadMedia } from '@/server/services/admin'

/** GET /api/admin/media — imágenes subidas. */
export const GET = adminRoute(async () => json({ items: await listMedia() }))

/** POST /api/admin/media — cuerpo: el archivo; encabezado X-File-Name con su nombre. */
export const POST = adminRoute(async (req, { user }) => {
  const length = Number(req.headers.get('content-length') ?? 0)
  if (length > MEDIA_MAX_BYTES) throw new HttpError(413, 'La imagen pesa más de 1 MB')
  const bytes = new Uint8Array(await req.arrayBuffer())
  let name = 'imagen'
  try {
    name = decodeURIComponent(req.headers.get('x-file-name') ?? 'imagen')
  } catch {
    // nombre mal codificado: se usa el genérico
  }
  return json(await uploadMedia(user.id, bytes, name), { status: 201 })
})
