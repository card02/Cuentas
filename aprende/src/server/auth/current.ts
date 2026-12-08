import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { SESSION_COOKIE, SESSION_DAYS, validateSessionToken } from './sessions'

export function sessionCookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  }
}

/** Usuario de la sesión actual (o null). Se consulta una sola vez por petición. */
export const getCurrentUser = cache(async () => {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (!token) return null
  const session = await validateSessionToken(token)
  return session?.user ?? null
})

/** Para páginas protegidas: si no hay sesión, manda a iniciar sesión. */
export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
}

/** Para páginas del editor: solo administradores (a los demás se les muestra "no encontrado"). */
export async function requireAdmin() {
  const user = await requireUser()
  if (user.role !== 'admin') notFound()
  return user
}
