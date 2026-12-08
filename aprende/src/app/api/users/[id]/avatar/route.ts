import { HttpError } from '@/server/errors'
import { authedRoute } from '@/server/http'
import { getAvatar } from '@/server/services/users'

const UUID = /^[0-9a-f-]{36}$/i

/** GET /api/users/:id/avatar — foto de perfil (solo para usuarios con sesión). */
export const GET = authedRoute<{ id: string }>(async (_req, { params }) => {
  const { id } = await params
  if (!UUID.test(id)) throw new HttpError(404, 'No encontrado')
  const avatar = await getAvatar(id)
  if (!avatar) throw new HttpError(404, 'Sin foto')
  return new Response(avatar.bytes as BodyInit, {
    headers: {
      'Content-Type': avatar.mime,
      // La URL lleva ?v=<fecha de actualización>, así que se puede guardar en caché mucho tiempo.
      'Cache-Control': 'private, max-age=31536000, immutable',
      'Content-Security-Policy': "default-src 'none'",
    },
  })
})
