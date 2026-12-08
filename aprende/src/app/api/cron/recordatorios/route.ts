import { createHash, timingSafeEqual } from 'node:crypto'
import type { NextRequest } from 'next/server'
import { pushConfigured, sendDueReminders } from '@/server/services/reminders'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const digest = (s: string) => createHash('sha256').update(s).digest()

/**
 * GET o POST /api/cron/recordatorios — lo llama un cron cada hora con
 * `Authorization: Bearer <CRON_SECRET>` (Vercel Cron lo agrega solo si CRON_SECRET existe).
 */
async function handler(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || !pushConfigured()) {
    return Response.json({ error: 'Recordatorios desactivados: faltan CRON_SECRET o las claves VAPID.' }, { status: 503 })
  }
  const given = req.headers.get('authorization') ?? ''
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }
  const summary = await sendDueReminders()
  return Response.json(summary)
}

export const GET = handler
export const POST = handler
