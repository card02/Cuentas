import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'
import type { z } from 'zod'
import { fieldErrors } from '@/lib/validation'
import { SESSION_COOKIE, validateSessionToken, type SessionUser } from './auth/sessions'
import { sessionCookieOptions } from './auth/current'
import { HttpError } from './errors'
import { isAdmin } from './services/users'

export { HttpError }

export const json = (data: unknown, init?: ResponseInit) => NextResponse.json(data, init)

/**
 * Protección CSRF para peticiones que cambian datos: el navegador debe venir del mismo sitio.
 * (La cookie de sesión además es SameSite=Lax.)
 */
function assertSameOrigin(req: NextRequest) {
  if (req.method === 'GET' || req.method === 'HEAD') return
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!origin || !host) throw new HttpError(403, 'Origen no permitido')
  try {
    if (new URL(origin).host !== host) throw new Error()
  } catch {
    throw new HttpError(403, 'Origen no permitido')
  }
}

export async function readJson<S extends z.ZodType>(req: NextRequest, schema: S): Promise<z.infer<S>> {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    throw new HttpError(400, 'El cuerpo de la petición no es JSON válido')
  }
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    const fields = fieldErrors(parsed.error)
    throw new HttpError(422, Object.values(fields)[0] ?? 'Datos no válidos', fields)
  }
  return parsed.data
}

type Ctx<P> = { params: Promise<P> }
type Handler<P> = (req: NextRequest, ctx: Ctx<P>) => Promise<Response>
type AuthedHandler<P> = (req: NextRequest, ctx: Ctx<P> & { user: SessionUser; token: string }) => Promise<Response>

/** Envuelve un handler de la API: valida origen y convierte errores en respuestas JSON. */
export function route<P = Record<string, never>>(handler: Handler<P>): Handler<P> {
  return async (req, ctx) => {
    try {
      assertSameOrigin(req)
      return await handler(req, ctx)
    } catch (err) {
      if (err instanceof HttpError) {
        return json({ error: err.message, fields: err.fields }, { status: err.status })
      }
      console.error(err)
      return json({ error: 'Ocurrió un error inesperado. Intenta de nuevo.' }, { status: 500 })
    }
  }
}

/** Igual que `route`, pero exige una sesión válida y entrega el usuario. */
export function authedRoute<P = Record<string, never>>(handler: AuthedHandler<P>): Handler<P> {
  return route<P>(async (req, ctx) => {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    const session = token ? await validateSessionToken(token) : null
    if (!session || !token) throw new HttpError(401, 'Tu sesión terminó. Inicia sesión de nuevo.')
    const res = await handler(req, { ...ctx, user: session.user, token })
    if (session.renewed && res instanceof NextResponse) {
      res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(session.expiresAt))
    }
    return res
  })
}

/** Igual que `authedRoute`, pero solo para administradores (editor de contenido). */
export function adminRoute<P = Record<string, never>>(handler: AuthedHandler<P>): Handler<P> {
  return authedRoute<P>(async (req, ctx) => {
    if (!isAdmin(ctx.user)) throw new HttpError(403, 'Solo los administradores pueden editar el contenido.')
    return handler(req, ctx)
  })
}

export function withSessionCookie(res: NextResponse, token: string, expiresAt: Date) {
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt))
  return res
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions(new Date(0)), maxAge: 0 })
  return res
}
