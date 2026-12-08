import { authedRoute, json, readJson } from '@/server/http'
import { setReminderHour } from '@/server/services/reminders'
import { reminderSchema } from '@/lib/validation'

/** PUT /api/me/reminder — { hour: 0..23 | null } hora local del recordatorio diario (null = apagado). */
export const PUT = authedRoute(async (req, { user }) => {
  const { hour } = await readJson(req, reminderSchema)
  await setReminderHour(user.id, hour)
  return json({ hour })
})
