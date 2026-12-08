import { NextResponse, type NextRequest } from 'next/server'
import { appOrigin, safeNextPath } from '@/server/app-url'
import { GOOGLE_COOKIE, googleEnabled, startGoogleFlow } from '@/server/auth/google'
import { SESSION_COOKIE, validateSessionToken } from '@/server/auth/sessions'
import { isValidTimeZone } from '@/lib/validation'

/**
 * GET /api/auth/google — manda a la pantalla de Google.
 *   ?next=/ruta  a dónde volver después · ?link=1  conectar Google a la cuenta con sesión · ?tz=  zona horaria
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const link = params.get('link') === '1'
  if (!googleEnabled()) {
    return NextResponse.redirect(new URL(link ? '/perfil?google=no-configurado#seguridad' : '/login?error=google-no-configurado', req.url))
  }
  if (link) {
    const token = req.cookies.get(SESSION_COOKIE)?.value
    if (!token || !(await validateSessionToken(token))) return NextResponse.redirect(new URL('/login', req.url))
  }
  const tz = params.get('tz') ?? undefined
  const { url, cookie } = startGoogleFlow(appOrigin(req), {
    next: safeNextPath(params.get('next')),
    link,
    tz: tz && tz.length <= 64 && isValidTimeZone(tz) ? tz : undefined,
  })
  const res = NextResponse.redirect(url)
  res.cookies.set(GOOGLE_COOKIE, cookie, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth/google',
    maxAge: 10 * 60,
  })
  return res
}
