import { SESSION_COOKIE, deleteSession } from '@/server/auth/sessions'
import { clearSessionCookie, json, route } from '@/server/http'

/** POST /api/auth/logout — cierra la sesión actual. */
export const POST = route(async (req) => {
  const token = req.cookies.get(SESSION_COOKIE)?.value
  if (token) await deleteSession(token)
  return clearSessionCookie(json({ ok: true }))
})
