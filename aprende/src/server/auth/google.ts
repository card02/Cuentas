import 'server-only'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import { getDb } from '../db/client'
import { oauthAccounts, users } from '../db/schema'
import { HttpError } from '../errors'
import { DEFAULT_TIMEZONE } from '../services/users'

/**
 * Inicio de sesión con Google (OAuth 2.0 / OpenID Connect, flujo "authorization code" con PKCE).
 * Se activa al definir GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET.
 */
export const GOOGLE_COOKIE = 'aprende_google'
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'

export const googleEnabled = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
export const googleRedirectUri = (origin: string) => `${origin}/api/auth/google/callback`

export type GoogleFlow = { state: string; verifier: string; next: string; link: boolean; tz?: string }

export function startGoogleFlow(origin: string, opts: { next: string; link: boolean; tz?: string }) {
  const state = randomBytes(24).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  const url = new URL(AUTH_URL)
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(origin),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString()
  const flow: GoogleFlow = { state, verifier, ...opts }
  return { url: url.toString(), cookie: Buffer.from(JSON.stringify(flow)).toString('base64url') }
}

export function readGoogleFlow(cookie: string | undefined, state: string | null): GoogleFlow {
  let flow: GoogleFlow | null = null
  try {
    flow = cookie ? (JSON.parse(Buffer.from(cookie, 'base64url').toString()) as GoogleFlow) : null
  } catch {
    flow = null
  }
  const a = Buffer.from(flow?.state ?? '')
  const b = Buffer.from(state ?? '')
  if (!flow || !state || a.length !== b.length || !timingSafeEqual(a, b)) throw new HttpError(400, 'estado')
  return flow
}

export type GoogleProfile = { sub: string; email: string; name: string }

/**
 * Revisa los datos del id_token. Llega directo del servidor de Google por HTTPS (no a través del
 * navegador), así que según OpenID Connect basta con validar emisor, audiencia y vencimiento.
 */
export function profileFromIdToken(idToken: string, clientId: string, now = Date.now()): GoogleProfile {
  const part = idToken.split('.')[1]
  if (!part) throw new HttpError(400, 'token')
  let claims: Record<string, unknown>
  try {
    claims = JSON.parse(Buffer.from(part, 'base64url').toString())
  } catch {
    throw new HttpError(400, 'token')
  }
  const iss = claims.iss
  const aud = claims.aud
  const exp = Number(claims.exp)
  if (iss !== 'https://accounts.google.com' && iss !== 'accounts.google.com') throw new HttpError(400, 'token')
  if (aud !== clientId && !(Array.isArray(aud) && aud.includes(clientId))) throw new HttpError(400, 'token')
  if (!exp || exp * 1000 < now) throw new HttpError(400, 'token')
  if (typeof claims.sub !== 'string' || typeof claims.email !== 'string') throw new HttpError(400, 'token')
  if (claims.email_verified !== true && claims.email_verified !== 'true') throw new HttpError(400, 'correo-sin-verificar')
  const name = typeof claims.name === 'string' && claims.name.trim() ? claims.name : claims.email.split('@')[0]!
  return { sub: claims.sub, email: claims.email.toLowerCase(), name }
}

export async function exchangeGoogleCode(code: string, verifier: string, origin: string): Promise<GoogleProfile> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(origin),
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
  })
  if (!res.ok) throw new HttpError(400, 'intercambio')
  const data = (await res.json()) as { id_token?: string }
  if (!data.id_token) throw new HttpError(400, 'token')
  return profileFromIdToken(data.id_token, process.env.GOOGLE_CLIENT_ID!)
}

/** Usuario disponible a partir de la parte local del correo: "ana.lopez@x.com" → "ana.lopez" (o "ana.lopez2"). */
async function freeUsername(email: string) {
  const db = await getDb()
  const base =
    email
      .split('@')[0]!
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, '')
      .slice(0, 16) || 'usuario'
  const padded = base.length >= 3 ? base : `${base}_aprende`.slice(0, 16)
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? padded : `${padded}${i + 1}`
    const [taken] = await db.select({ id: users.id }).from(users).where(sql`lower(${users.username}) = ${candidate}`)
    if (!taken) return candidate
  }
  return `${padded.slice(0, 12)}${randomBytes(3).toString('hex')}`.slice(0, 20)
}

/**
 * Devuelve el usuario que corresponde a una cuenta de Google:
 * 1. Si ya está vinculada, ese usuario.
 * 2. Si `linkTo` viene (persona con sesión en "Conectar Google"), la vincula a esa cuenta.
 * 3. Si existe una cuenta con el mismo correo y ese correo ya se comprobó, la vincula.
 *    Si el correo no se ha comprobado, no se vincula sola (evita que alguien registre un correo
 *    ajeno y luego herede la cuenta): hay que entrar con contraseña y conectar Google desde el perfil.
 * 4. Si no existe, crea una cuenta nueva sin contraseña.
 */
export async function signInWithGoogle(profile: GoogleProfile, opts: { linkTo?: string; timezone?: string } = {}) {
  const db = await getDb()
  const [linked] = await db
    .select({ userId: oauthAccounts.userId })
    .from(oauthAccounts)
    .where(and(eq(oauthAccounts.provider, 'google'), eq(oauthAccounts.providerUserId, profile.sub)))
  if (linked) {
    if (opts.linkTo && linked.userId !== opts.linkTo) throw new HttpError(409, 'google-en-otra-cuenta')
    return { userId: linked.userId, created: false }
  }

  const link = async (userId: string) => {
    await db.insert(oauthAccounts).values({ provider: 'google', providerUserId: profile.sub, userId, email: profile.email })
    await db
      .update(users)
      .set({ emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())` })
      .where(and(eq(users.id, userId), sql`lower(${users.email}) = ${profile.email}`))
  }

  if (opts.linkTo) {
    const [other] = await db
      .select({ id: oauthAccounts.userId })
      .from(oauthAccounts)
      .where(and(eq(oauthAccounts.userId, opts.linkTo), eq(oauthAccounts.provider, 'google')))
    if (other) throw new HttpError(409, 'ya-conectada')
    await link(opts.linkTo)
    return { userId: opts.linkTo, created: false }
  }

  const [existing] = await db
    .select({ id: users.id, verified: users.emailVerifiedAt })
    .from(users)
    .where(sql`lower(${users.email}) = ${profile.email}`)
  if (existing) {
    if (!existing.verified) throw new HttpError(409, 'vincular-desde-perfil')
    await link(existing.id)
    return { userId: existing.id, created: false }
  }

  const [user] = await db
    .insert(users)
    .values({
      email: profile.email,
      username: await freeUsername(profile.email),
      displayName: profile.name.slice(0, 40),
      passwordHash: null,
      emailVerifiedAt: new Date(),
      timezone: opts.timezone || DEFAULT_TIMEZONE,
    })
    .returning({ id: users.id })
  await db.insert(oauthAccounts).values({ provider: 'google', providerUserId: profile.sub, userId: user!.id, email: profile.email })
  return { userId: user!.id, created: true }
}

export async function unlinkGoogle(userId: string) {
  const db = await getDb()
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, userId))
  if (!row?.hash) throw new HttpError(400, 'Primero crea una contraseña: si no, no podrías volver a entrar.')
  await db.delete(oauthAccounts).where(and(eq(oauthAccounts.userId, userId), eq(oauthAccounts.provider, 'google')))
}
