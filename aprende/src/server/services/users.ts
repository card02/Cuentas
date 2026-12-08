import { and, eq, ne, or, sql } from 'drizzle-orm'
import type { z } from 'zod'
import type { profileSchema, registerSchema } from '@/lib/validation'
import { getDummyHash, hashPassword, verifyPassword } from '../auth/password'
import { getDb } from '../db/client'
import { passwordResets, users } from '../db/schema'
import { HttpError } from '../errors'

export const DEFAULT_TIMEZONE = process.env.DEFAULT_TIMEZONE || 'America/Guatemala'

const publicColumns = {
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
}

export const isAdmin = (user: { role: string }) => user.role === 'admin'

async function assertAvailable(fields: { email?: string; username?: string }, exceptUserId?: string) {
  const db = await getDb()
  const conds = []
  if (fields.email) conds.push(sql`lower(${users.email}) = ${fields.email.toLowerCase()}`)
  if (fields.username) conds.push(sql`lower(${users.username}) = ${fields.username.toLowerCase()}`)
  if (!conds.length) return
  const rows = await db
    .select({ email: users.email, username: users.username })
    .from(users)
    .where(and(or(...conds), exceptUserId ? ne(users.id, exceptUserId) : undefined))
  const errors: Record<string, string> = {}
  for (const r of rows) {
    if (fields.email && r.email.toLowerCase() === fields.email.toLowerCase()) errors.email = 'Ese correo ya está registrado'
    if (fields.username && r.username.toLowerCase() === fields.username.toLowerCase())
      errors.username = 'Ese usuario ya está en uso'
  }
  if (Object.keys(errors).length) throw new HttpError(409, Object.values(errors)[0]!, errors)
}

export async function registerUser(input: z.infer<typeof registerSchema>) {
  await assertAvailable({ email: input.email, username: input.username })
  const db = await getDb()
  try {
    const [user] = await db
      .insert(users)
      .values({
        email: input.email,
        username: input.username,
        displayName: input.displayName,
        passwordHash: await hashPassword(input.password),
        timezone: input.timezone ?? DEFAULT_TIMEZONE,
      })
      .returning(publicColumns)
    return user!
  } catch (err) {
    // Carrera entre dos registros iguales: el índice único lo detiene.
    if (String((err as { code?: string }).code) === '23505' || /unique/i.test(String(err))) {
      throw new HttpError(409, 'Ese correo o usuario ya está en uso')
    }
    throw err
  }
}

/** Acepta correo o nombre de usuario. Mismo mensaje en ambos fallos para no revelar qué cuentas existen. */
export async function authenticate(identifier: string, password: string) {
  const db = await getDb()
  const id = identifier.trim().toLowerCase()
  const [row] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(id.includes('@') ? sql`lower(${users.email}) = ${id}` : sql`lower(${users.username}) = ${id}`)
    .limit(1)
  // Siempre se calcula un hash (aunque la cuenta no exista o no tenga contraseña) para no revelar nada por el tiempo de respuesta.
  const ok = await verifyPassword(password, row?.passwordHash ?? (await getDummyHash()))
  if (!row?.passwordHash || !ok) throw new HttpError(401, 'Correo/usuario o contraseña incorrectos')
  return row.id
}

export async function getUser(userId: string) {
  const db = await getDb()
  const [user] = await db.select(publicColumns).from(users).where(eq(users.id, userId)).limit(1)
  if (!user) throw new HttpError(404, 'Usuario no encontrado')
  return user
}

/** Datos de la cuenta para la sección de seguridad del perfil. */
export async function getAccountSecurity(userId: string) {
  const db = await getDb()
  const [row] = await db
    .select({
      hasPassword: sql<boolean>`${users.passwordHash} is not null`,
      google: sql<boolean>`exists (select 1 from oauth_accounts o where o.user_id = ${users.id} and o.provider = 'google')`,
    })
    .from(users)
    .where(eq(users.id, userId))
  return { hasPassword: !!row?.hasPassword, google: !!row?.google }
}

export async function findUserIdByEmail(email: string) {
  const db = await getDb()
  const [row] = await db
    .select({ id: users.id, emailVerifiedAt: users.emailVerifiedAt })
    .from(users)
    .where(sql`lower(${users.email}) = ${email.trim().toLowerCase()}`)
    .limit(1)
  return row ?? null
}

/** Cambia el rol de una cuenta (correo o usuario). Lo usa el script `npm run admin`. */
export async function setRole(identifier: string, role: 'user' | 'admin') {
  const db = await getDb()
  const id = identifier.trim().toLowerCase()
  const [row] = await db
    .update(users)
    .set({ role, updatedAt: new Date() })
    .where(id.includes('@') ? sql`lower(${users.email}) = ${id}` : sql`lower(${users.username}) = ${id}`)
    .returning({ username: users.username, email: users.email, role: users.role })
  return row ?? null
}

export async function updateProfile(userId: string, input: z.infer<typeof profileSchema>) {
  await assertAvailable({ email: input.email, username: input.username }, userId)
  const db = await getDb()
  const [before] = await db.select({ email: users.email }).from(users).where(eq(users.id, userId))
  // Un correo nuevo todavía no está comprobado.
  const emailChanged = !!input.email && input.email.toLowerCase() !== before?.email.toLowerCase()
  const [user] = await db
    .update(users)
    .set({ ...input, ...(emailChanged ? { emailVerifiedAt: null } : {}), updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning(publicColumns)
  if (!user) throw new HttpError(404, 'Usuario no encontrado')
  // Los enlaces de recuperación enviados al correo anterior ya no deben servir para el nuevo.
  if (emailChanged) await db.delete(passwordResets).where(eq(passwordResets.userId, userId))
  return user
}

/** Cambia la contraseña. Si la cuenta aún no tiene (creada con Google), la define sin pedir la actual. */
export async function changePassword(userId: string, currentPassword: string | undefined, newPassword: string) {
  const db = await getDb()
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, userId))
  if (!row) throw new HttpError(404, 'Usuario no encontrado')
  if (row.hash && !(currentPassword && (await verifyPassword(currentPassword, row.hash)))) {
    throw new HttpError(400, 'La contraseña actual no es correcta', { currentPassword: 'La contraseña actual no es correcta' })
  }
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(newPassword), updatedAt: new Date() })
    .where(eq(users.id, userId))
}

// ─── Foto de perfil ─────────────────────────────────────────────────────────

export const AVATAR_MAX_BYTES = 512 * 1024
export const AVATAR_TYPES = ['image/webp', 'image/jpeg', 'image/png'] as const

/** Revisa los primeros bytes: no basta con confiar en el tipo que declara el navegador. */
export function sniffImageType(bytes: Uint8Array): (typeof AVATAR_TYPES)[number] | null {
  const b = bytes
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
    return 'image/webp'
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  return null
}

export async function setAvatar(userId: string, bytes: Uint8Array) {
  if (bytes.byteLength === 0) throw new HttpError(400, 'La imagen está vacía')
  if (bytes.byteLength > AVATAR_MAX_BYTES) throw new HttpError(413, 'La imagen pesa demasiado (máximo 512 KB)')
  const mime = sniffImageType(bytes)
  if (!mime) throw new HttpError(415, 'Usa una imagen JPG, PNG o WebP')
  const db = await getDb()
  const now = new Date()
  await db
    .update(users)
    .set({ avatar: bytes, avatarMime: mime, avatarUpdatedAt: now, updatedAt: now })
    .where(eq(users.id, userId))
  return { avatarUpdatedAt: now }
}

export async function removeAvatar(userId: string) {
  const db = await getDb()
  await db
    .update(users)
    .set({ avatar: null, avatarMime: null, avatarUpdatedAt: null, updatedAt: new Date() })
    .where(eq(users.id, userId))
}

export async function getAvatar(userId: string) {
  const db = await getDb()
  const [row] = await db
    .select({ avatar: users.avatar, mime: users.avatarMime, updatedAt: users.avatarUpdatedAt })
    .from(users)
    .where(eq(users.id, userId))
  if (!row?.avatar || !row.mime) return null
  return { bytes: new Uint8Array(row.avatar), mime: row.mime, updatedAt: row.updatedAt }
}
