import { z } from 'zod'
import { authedRoute, json, readJson } from '@/server/http'
import { removeSubscription, saveSubscription } from '@/server/services/reminders'
import { pushSubscriptionSchema } from '@/lib/validation'

/** POST /api/me/push — guarda la suscripción push de este dispositivo. */
export const POST = authedRoute(async (req, { user }) => {
  const sub = await readJson(req, pushSubscriptionSchema)
  await saveSubscription(user.id, sub, req.headers.get('user-agent'))
  return json({ ok: true })
})

/** DELETE /api/me/push — { endpoint } quita la suscripción de este dispositivo. */
export const DELETE = authedRoute(async (req, { user }) => {
  const { endpoint } = await readJson(req, z.object({ endpoint: z.string().max(1000) }))
  await removeSubscription(user.id, endpoint)
  return json({ ok: true })
})
