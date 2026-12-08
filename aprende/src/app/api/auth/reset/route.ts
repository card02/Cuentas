import { createSession } from '@/server/auth/sessions'
import { json, readJson, route, withSessionCookie } from '@/server/http'
import { resetPassword } from '@/server/services/password-reset'
import { resetPasswordSchema } from '@/lib/validation'

/** POST /api/auth/reset — define la nueva contraseña con el enlace del correo e inicia sesión. */
export const POST = route(async (req) => {
  const { token, password } = await readJson(req, resetPasswordSchema)
  const userId = await resetPassword(token, password)
  const { token: session, expiresAt } = await createSession(userId, req.headers.get('user-agent'))
  return withSessionCookie(json({ ok: true }), session, expiresAt)
})
