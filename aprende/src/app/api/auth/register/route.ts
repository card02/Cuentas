import { createSession } from '@/server/auth/sessions'
import { json, readJson, route, withSessionCookie } from '@/server/http'
import { registerUser } from '@/server/services/users'
import { registerSchema } from '@/lib/validation'

/** POST /api/auth/register — crea la cuenta e inicia sesión. */
export const POST = route(async (req) => {
  const input = await readJson(req, registerSchema)
  const user = await registerUser(input)
  const { token, expiresAt } = await createSession(user.id, req.headers.get('user-agent'))
  return withSessionCookie(json({ user }, { status: 201 }), token, expiresAt)
})
