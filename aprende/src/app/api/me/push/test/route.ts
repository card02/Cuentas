import { authedRoute, json } from '@/server/http'
import { sendTestNotification } from '@/server/services/reminders'

/** POST /api/me/push/test — manda una notificación de prueba a los dispositivos del usuario. */
export const POST = authedRoute(async (_req, { user }) => json(await sendTestNotification(user.id)))
