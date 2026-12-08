import { HttpError } from '@/server/errors'
import { authedRoute, json } from '@/server/http'
import { AVATAR_MAX_BYTES, removeAvatar, setAvatar } from '@/server/services/users'

/** PUT /api/me/avatar — cuerpo: la imagen (ya recortada y reducida en el navegador). */
export const PUT = authedRoute(async (req, { user }) => {
  const length = Number(req.headers.get('content-length') ?? 0)
  if (length > AVATAR_MAX_BYTES) throw new HttpError(413, 'La imagen pesa demasiado (máximo 512 KB)')
  const bytes = new Uint8Array(await req.arrayBuffer())
  const { avatarUpdatedAt } = await setAvatar(user.id, bytes)
  return json({ avatarUpdatedAt })
})

/** DELETE /api/me/avatar — quita la foto de perfil. */
export const DELETE = authedRoute(async (_req, { user }) => {
  await removeAvatar(user.id)
  return json({ ok: true })
})
