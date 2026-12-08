import { authedRoute, json, readJson } from '@/server/http'
import { getUser, updateProfile } from '@/server/services/users'
import { profileSchema } from '@/lib/validation'

/** GET /api/me — datos del usuario actual. */
export const GET = authedRoute(async (_req, { user }) => json({ user: await getUser(user.id) }))

/** PATCH /api/me — actualiza nombre, usuario, correo, bio, meta diaria o zona horaria. */
export const PATCH = authedRoute(async (req, { user }) => {
  const input = await readJson(req, profileSchema)
  return json({ user: await updateProfile(user.id, input) })
})
