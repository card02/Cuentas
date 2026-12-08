import { z } from 'zod'

export const DAILY_GOALS = [10, 20, 30, 50] as const

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'El correo es demasiado largo')
  .pipe(z.email('Escribe un correo válido'))

export const username = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'El usuario necesita al menos 3 caracteres')
  .max(20, 'El usuario puede tener máximo 20 caracteres')
  .regex(/^[a-z0-9_.]+$/, 'Usa solo letras sin acento, números, punto o guion bajo')

const displayName = z.string().trim().min(1, 'Escribe tu nombre').max(40, 'Máximo 40 caracteres')

const password = z
  .string()
  .min(8, 'La contraseña necesita al menos 8 caracteres')
  .max(128, 'La contraseña es demasiado larga')

export function isValidTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

const timezone = z.string().max(64).refine(isValidTimeZone, 'Zona horaria no válida')

export const registerSchema = z.object({
  displayName,
  username,
  email,
  password,
  timezone: timezone.optional(),
})

export const loginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(1, 'Escribe tu correo o usuario').max(254),
  password: z.string().min(1, 'Escribe tu contraseña').max(128),
})

export const profileSchema = z
  .object({
    displayName,
    username,
    email,
    bio: z.string().trim().max(160, 'Máximo 160 caracteres'),
    dailyGoalXp: z.number().int().refine((n) => (DAILY_GOALS as readonly number[]).includes(n), 'Meta no válida'),
    timezone,
  })
  .partial()

export const passwordChangeSchema = z.object({
  /** Opcional solo para cuentas creadas con Google que todavía no tienen contraseña. */
  currentPassword: z.string().max(128).optional(),
  newPassword: password,
})

export const forgotPasswordSchema = z.object({ email })

export const resetPasswordSchema = z.object({
  token: z.string().min(20, 'El enlace no es válido').max(200, 'El enlace no es válido'),
  password,
})

export const reminderSchema = z.object({
  /** Hora local del recordatorio (0–23) o null para apagarlo. */
  hour: z.number().int().min(0).max(23).nullable(),
})

/**
 * Servicios de notificaciones de los navegadores (Chrome/Edge/Android, Firefox, Windows, Safari/iPhone).
 * Solo se aceptan esos: el servidor hace peticiones a esta dirección y no debe poder apuntar a otro sitio.
 */
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com|web\.push\.apple\.com|[\w-]+\.push\.apple\.com)$/

export function isPushEndpoint(url: string) {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && !u.port && PUSH_HOSTS.test(u.hostname)
  } catch {
    return false
  }
}

export const pushSubscriptionSchema = z.object({
  endpoint: z.url('Suscripción no válida').max(1000).refine(isPushEndpoint, 'Este navegador usa un servicio de notificaciones no admitido'),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
})

export const completeLessonSchema = z.object({
  answers: z.record(z.string().max(120), z.unknown()),
  durationSec: z.number().int().min(0).max(24 * 3600).default(0),
  /** Cuándo se terminó, si se hizo sin conexión y se envía después. */
  completedAt: z.iso.datetime({ offset: true }).optional(),
})

export const completeReviewSchema = completeLessonSchema

export const labSolveSchema = z.object({
  query: z.string().trim().min(1, 'Escribe una consulta').max(5000, 'La consulta es demasiado larga'),
  attempts: z.number().int().min(1).max(1000).default(1),
})

/** Convierte los errores de zod en { campo: mensaje } para mostrarlos junto a cada campo. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    out[key] ??= issue.message
  }
  return out
}
