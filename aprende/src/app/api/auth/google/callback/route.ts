import { NextResponse, type NextRequest } from 'next/server'
import { appOrigin } from '@/server/app-url'
import { GOOGLE_COOKIE, exchangeGoogleCode, readGoogleFlow, signInWithGoogle, type GoogleFlow } from '@/server/auth/google'
import { SESSION_COOKIE, createSession, validateSessionToken } from '@/server/auth/sessions'
import { HttpError } from '@/server/errors'
import { withSessionCookie } from '@/server/http'

/** GET /api/auth/google/callback — Google regresa aquí con un código de un solo uso. */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  let flow: GoogleFlow | null = null
  const fail = (code: string) => {
    const target = flow?.link ? `/perfil?google=${code}#seguridad` : `/login?error=${code}`
    const res = NextResponse.redirect(new URL(target, req.url))
    res.cookies.delete({ name: GOOGLE_COOKIE, path: '/api/auth/google' })
    return res
  }
  try {
    flow = readGoogleFlow(req.cookies.get(GOOGLE_COOKIE)?.value, params.get('state'))
    if (params.get('error')) return fail('google-cancelado')
    const code = params.get('code')
    if (!code) return fail('google')

    let linkTo: string | undefined
    if (flow.link) {
      const token = req.cookies.get(SESSION_COOKIE)?.value
      const session = token ? await validateSessionToken(token) : null
      if (!session) return fail('sesion')
      linkTo = session.user.id
    }
    const profile = await exchangeGoogleCode(code, flow.verifier, appOrigin(req))
    const { userId } = await signInWithGoogle(profile, { linkTo, timezone: flow.tz })

    if (flow.link) {
      const res = NextResponse.redirect(new URL('/perfil?google=conectada#seguridad', req.url))
      res.cookies.delete({ name: GOOGLE_COOKIE, path: '/api/auth/google' })
      return res
    }
    const { token, expiresAt } = await createSession(userId, req.headers.get('user-agent'))
    const res = NextResponse.redirect(new URL(flow.next, req.url))
    res.cookies.delete({ name: GOOGLE_COOKIE, path: '/api/auth/google' })
    return withSessionCookie(res, token, expiresAt)
  } catch (err) {
    if (err instanceof HttpError) return fail(err.status === 409 ? err.message : 'google')
    console.error('[google]', err)
    return fail('google')
  }
}
