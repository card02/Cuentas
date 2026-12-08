import { deleteOtherSessions } from '@/server/auth/sessions'
import { authedRoute, json, readJson } from '@/server/http'
import { changePassword } from '@/server/services/users'
import { passwordChangeSchema } from '@/lib/validation'

/** POST /api/me/password — cambia la contraseña y cierra las demás sesiones. */
export const POST = authedRoute(async (req, { user, token }) => {
  const { currentPassword, newPassword } = await readJson(req, passwordChangeSchema)
  await changePassword(user.id, currentPassword, newPassword)
  await deleteOtherSessions(user.id, token)
  return json({ ok: true })
})
