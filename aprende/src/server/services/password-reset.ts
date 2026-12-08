import { randomBytes } from 'node:crypto'
import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import { hashPassword } from '../auth/password'
import { deleteAllSessions, hashToken } from '../auth/sessions'
import { getDb } from '../db/client'
import { passwordResets, users } from '../db/schema'
import { buttonEmail, sendEmail } from '../email'
import { HttpError } from '../errors'
import { findUserIdByEmail } from './users'

const RESET_MINUTES = 60
const RESEND_AFTER_SECONDS = 60

/**
 * Envía un enlace para restablecer la contraseña. No revela si el correo existe:
 * quien llama siempre recibe la misma respuesta.
 */
export async function requestPasswordReset(email: string, origin: string) {
  const user = await findUserIdByEmail(email)
  if (!user) return
  const db = await getDb()
  // Evita que alguien llene de correos el buzón de otra persona.
  const [last] = await db
    .select({ createdAt: passwordResets.createdAt })
    .from(passwordResets)
    .where(eq(passwordResets.userId, user.id))
    .orderBy(desc(passwordResets.createdAt))
    .limit(1)
  if (last && Date.now() - last.createdAt.getTime() < RESEND_AFTER_SECONDS * 1000) return

  const token = randomBytes(32).toString('base64url')
  await db.insert(passwordResets).values({
    id: hashToken(token),
    userId: user.id,
    expiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
  })
  const url = `${origin}/restablecer?token=${token}`
  await sendEmail(
    buttonEmail({
      to: email,
      subject: 'Restablece tu contraseña de Aprende',
      intro: 'Recibimos una solicitud para cambiar la contraseña de tu cuenta. Usa el botón para elegir una nueva.',
      button: 'Elegir nueva contraseña',
      url,
      outro: `El enlace vence en ${RESET_MINUTES} minutos y sirve una sola vez. Si no lo pediste tú, ignora este correo: tu contraseña no cambia.`,
    }),
  )
}

/** Cambia la contraseña con un enlace válido, cierra todas las sesiones y marca el correo como comprobado. */
export async function resetPassword(token: string, newPassword: string) {
  const db = await getDb()
  const id = hashToken(token)
  const passwordHash = await hashPassword(newPassword)
  const userId = await db.transaction(async (tx) => {
    const [reset] = await tx
      .update(passwordResets)
      .set({ usedAt: new Date() })
      .where(and(eq(passwordResets.id, id), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
      .returning({ userId: passwordResets.userId })
    if (!reset) throw new HttpError(400, 'El enlace venció o ya se usó. Pide uno nuevo.')
    const now = new Date()
    const [user] = await tx.select({ verified: users.emailVerifiedAt }).from(users).where(eq(users.id, reset.userId))
    await tx
      .update(users)
      .set({ passwordHash, emailVerifiedAt: user?.verified ?? now, updatedAt: now })
      .where(eq(users.id, reset.userId))
    // Los demás enlaces pendientes dejan de servir.
    await tx.delete(passwordResets).where(and(eq(passwordResets.userId, reset.userId), isNull(passwordResets.usedAt)))
    return reset.userId
  })
  await deleteAllSessions(userId)
  return userId
}
