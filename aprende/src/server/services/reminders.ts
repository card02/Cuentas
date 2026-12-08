import { and, eq, inArray, isNotNull, sql } from 'drizzle-orm'
import { localDate } from '@/lib/progress'
import { isPushEndpoint } from '@/lib/validation'
import { getDb } from '../db/client'
import { pushSubscriptions, users } from '../db/schema'
import { HttpError } from '../errors'
import { getStats } from './stats'

/**
 * Recordatorios de racha con notificaciones push (Web Push + VAPID).
 *
 * Cada hora, un cron llama a /api/cron/recordatorios. A quien tenga recordatorio,
 * ya pasó su hora (en su zona horaria), no ha practicado hoy y no recibió aviso hoy,
 * se le manda una notificación a cada dispositivo suscrito.
 */

export type PushPayload = { title: string; body: string; url: string; tag: string }
export type PushTarget = { endpoint: string; p256dh: string; auth: string }
/** Resultado de enviar a un dispositivo: `gone` = la suscripción ya no existe (se borra). */
export type PushResult = 'ok' | 'gone' | 'error'
export type PushSender = (target: PushTarget, payload: PushPayload) => Promise<PushResult>

export const pushConfigured = () => !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)
export const vapidPublicKey = () => process.env.VAPID_PUBLIC_KEY ?? null

/** Envío real con la librería web-push. */
export const webPushSender: PushSender = async (target, payload) => {
  const webpush = (await import('web-push')).default
  try {
    await webpush.sendNotification(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(payload),
      {
        TTL: 4 * 60 * 60,
        urgency: 'normal',
        topic: payload.tag.slice(0, 32),
        vapidDetails: {
          subject: process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
          publicKey: process.env.VAPID_PUBLIC_KEY!,
          privateKey: process.env.VAPID_PRIVATE_KEY!,
        },
      },
    )
    return 'ok'
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode
    if (status === 404 || status === 410) return 'gone'
    console.error('[push] Falló el envío:', status ?? err)
    return 'error'
  }
}

// ─── Suscripciones y preferencia ─────────────────────────────────────────────

export async function saveSubscription(userId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }, userAgent: string | null) {
  if (!isPushEndpoint(sub.endpoint)) throw new HttpError(422, 'Servicio de notificaciones no admitido')
  const db = await getDb()
  // Un dispositivo pertenece a quien inició sesión en él por última vez.
  const values = { endpoint: sub.endpoint, userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth, userAgent: userAgent?.slice(0, 300) ?? null }
  await db.insert(pushSubscriptions).values(values).onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: values })
}

export async function removeSubscription(userId: string, endpoint: string) {
  const db = await getDb()
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)))
}

export async function countSubscriptions(userId: string) {
  const db = await getDb()
  const [row] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId))
  return row?.n ?? 0
}

export async function setReminderHour(userId: string, hour: number | null) {
  const db = await getDb()
  await db.update(users).set({ reminderHour: hour, updatedAt: new Date() }).where(eq(users.id, userId))
}

async function sendToUser(userId: string, payload: PushPayload, send: PushSender) {
  const db = await getDb()
  const subs = await db
    .select({ endpoint: pushSubscriptions.endpoint, p256dh: pushSubscriptions.p256dh, auth: pushSubscriptions.auth })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, userId))
  const results = await Promise.all(subs.map(async (s) => ({ endpoint: s.endpoint, result: await send(s, payload) })))
  const gone = results.filter((r) => r.result === 'gone').map((r) => r.endpoint)
  if (gone.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.endpoint, gone))
  return { sent: results.filter((r) => r.result === 'ok').length, removed: gone.length }
}

/** Notificación de prueba (botón en el perfil). */
export async function sendTestNotification(userId: string, send: PushSender = webPushSender) {
  if (send === webPushSender && !pushConfigured()) throw new HttpError(503, 'Las notificaciones no están configuradas en este servidor.')
  const r = await sendToUser(
    userId,
    { title: 'Aprende', body: '¡Listo! Así te llegarán los recordatorios.', url: '/aprende', tag: 'prueba' },
    send,
  )
  if (!r.sent) throw new HttpError(404, 'No encontramos este dispositivo. Vuelve a activar los recordatorios.')
  return r
}

// ─── Envío programado ────────────────────────────────────────────────────────

export function localHour(date: Date, timeZone: string) {
  try {
    return Number(new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(date))
  } catch {
    return date.getUTCHours()
  }
}

/** Texto del recordatorio según cómo va la racha. */
export function reminderMessage(streak: number, goal: number): PushPayload {
  if (streak > 0) {
    return {
      title: `🔥 ¡Cuida tu racha de ${streak} ${streak === 1 ? 'día' : 'días'}!`,
      body: 'Una lección de 5 minutos basta para no perderla hoy.',
      url: '/aprende',
      tag: 'racha',
    }
  }
  return {
    title: 'Es hora de aprender',
    body: `Tu meta de hoy son ${goal} XP. ¿Una lección rápida?`,
    url: '/aprende',
    tag: 'racha',
  }
}

/** Busca a quién toca avisarle ahora y le manda el recordatorio. Devuelve un resumen. */
export async function sendDueReminders(now = new Date(), send: PushSender = webPushSender) {
  const db = await getDb()
  const candidates = await db
    .select({
      id: users.id,
      timezone: users.timezone,
      dailyGoalXp: users.dailyGoalXp,
      reminderHour: users.reminderHour,
      lastReminderOn: users.lastReminderOn,
    })
    .from(users)
    .where(and(isNotNull(users.reminderHour), sql`exists (select 1 from push_subscriptions p where p.user_id = ${users.id})`))
    .limit(5000)

  const summary = { checked: candidates.length, due: 0, sent: 0, skippedPracticed: 0, removed: 0 }
  for (const u of candidates) {
    const today = localDate(now, u.timezone)
    if (u.lastReminderOn === today || localHour(now, u.timezone) < u.reminderHour!) continue
    summary.due++
    const stats = await getStats(u.id, { timezone: u.timezone, dailyGoalXp: u.dailyGoalXp })
    // Se marca el día aunque ya haya practicado: así no se vuelve a revisar cada hora.
    await db.update(users).set({ lastReminderOn: today }).where(eq(users.id, u.id))
    if (stats.today.xp > 0) {
      summary.skippedPracticed++
      continue
    }
    const r = await sendToUser(u.id, reminderMessage(stats.streak.current, u.dailyGoalXp), send)
    summary.sent += r.sent
    summary.removed += r.removed
  }
  return summary
}
