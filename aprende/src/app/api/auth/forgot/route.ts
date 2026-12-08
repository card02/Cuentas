import { appOrigin } from '@/server/app-url'
import { json, readJson, route } from '@/server/http'
import { requestPasswordReset } from '@/server/services/password-reset'
import { forgotPasswordSchema } from '@/lib/validation'

/** POST /api/auth/forgot — envía el enlace para restablecer. Responde igual exista o no la cuenta. */
export const POST = route(async (req) => {
  const { email } = await readJson(req, forgotPasswordSchema)
  const origin = appOrigin(req)
  try {
    await requestPasswordReset(email, origin)
  } catch (err) {
    console.error('[correo] No se pudo enviar el enlace de restablecimiento:', err)
  }
  return json({ ok: true })
})
