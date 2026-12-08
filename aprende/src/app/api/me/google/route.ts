import { unlinkGoogle } from '@/server/auth/google'
import { authedRoute, json } from '@/server/http'

/** DELETE /api/me/google — desconecta la cuenta de Google (solo si ya hay contraseña). */
export const DELETE = authedRoute(async (_req, { user }) => {
  await unlinkGoogle(user.id)
  return json({ ok: true })
})
