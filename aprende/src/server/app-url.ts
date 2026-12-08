import 'server-only'
import type { NextRequest } from 'next/server'
import { HttpError } from './errors'

/**
 * Dirección pública de la app, para armar enlaces que salen por correo o que se registran en Google.
 * En producción no se confía en el encabezado Host (alguien podría falsearlo para que el enlace
 * apunte a otro sitio): se usa APP_URL o, en Vercel, el dominio de producción del proyecto.
 */
export function appOrigin(req: NextRequest) {
  const configured =
    process.env.APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
  if (configured) return configured.replace(/\/+$/, '')
  if (process.env.NODE_ENV === 'production') {
    throw new HttpError(500, 'Falta configurar APP_URL (la dirección pública de la app) en el servidor.')
  }
  return req.nextUrl.origin
}

/** Solo rutas internas ("/algo"), para no redirigir a otros sitios después de iniciar sesión. */
export function safeNextPath(next: string | null | undefined, fallback = '/aprende') {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback
  return next
}
