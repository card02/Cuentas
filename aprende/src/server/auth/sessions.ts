import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, lt } from 'drizzle-orm'
import { getDb } from '../db/client'
import { sessions, users, type User } from '../db/schema'

export const SESSION_COOKIE = 'aprende_session'
export const SESSION_DAYS = 30
const RENEW_WHEN_DAYS_LEFT = 15
const DAY = 24 * 60 * 60 * 1000

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

/** Crea una sesión y devuelve el token que irá en la cookie (en la BD solo queda su hash). */
export async function createSession(userId: string, userAgent?: string | null) {
  const db = await getDb()
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY)
  await db.insert(sessions).values({
    id: hashToken(token),
    userId,
    expiresAt,
    userAgent: userAgent?.slice(0, 300) ?? null,
  })
  // Limpieza oportunista de sesiones vencidas.
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()))
  return { token, expiresAt }
}

export type SessionUser = Omit<User, 'passwordHash' | 'avatar' | 'lastReminderOn'>

/** Busca la sesión del token. Si le quedan pocos días, la extiende (sesión deslizante). */
export async function validateSessionToken(token: string) {
  const db = await getDb()
  const id = hashToken(token)
  const [row] = await db
    .select({
      expiresAt: sessions.expiresAt,
      user: {
        id: users.id,
        email: users.email,
        username: users.username,
        displayName: users.displayName,
        bio: users.bio,
        role: users.role,
        emailVerifiedAt: users.emailVerifiedAt,
        avatarMime: users.avatarMime,
        avatarUpdatedAt: users.avatarUpdatedAt,
        dailyGoalXp: users.dailyGoalXp,
        timezone: users.timezone,
        reminderHour: users.reminderHour,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      },
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())))
    .limit(1)
  if (!row) return null

  let expiresAt = row.expiresAt
  if (expiresAt.getTime() - Date.now() < RENEW_WHEN_DAYS_LEFT * DAY) {
    expiresAt = new Date(Date.now() + SESSION_DAYS * DAY)
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id))
  }
  return { user: row.user as SessionUser, expiresAt, renewed: expiresAt !== row.expiresAt }
}

export async function deleteSession(token: string) {
  const db = await getDb()
  await db.delete(sessions).where(eq(sessions.id, hashToken(token)))
}

export async function deleteAllSessions(userId: string) {
  const db = await getDb()
  await db.delete(sessions).where(eq(sessions.userId, userId))
}

export async function deleteOtherSessions(userId: string, keepToken?: string) {
  const db = await getDb()
  const all = await db.select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, userId))
  const keep = keepToken ? hashToken(keepToken) : null
  for (const s of all) if (s.id !== keep) await db.delete(sessions).where(eq(sessions.id, s.id))
}
