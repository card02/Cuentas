import { createSession } from '@/server/auth/sessions'
import { json, readJson, route, withSessionCookie } from '@/server/http'
import { authenticate, getUser } from '@/server/services/users'
import { loginSchema } from '@/lib/validation'

/** POST /api/auth/login — acepta correo o usuario. */
export const POST = route(async (req) => {
  const { identifier, password } = await readJson(req, loginSchema)
  const userId = await authenticate(identifier, password)
  const { token, expiresAt } = await createSession(userId, req.headers.get('user-agent'))
  return withSessionCookie(json({ user: await getUser(userId) }), token, expiresAt)
})
