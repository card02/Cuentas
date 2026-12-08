import { sql } from 'drizzle-orm'
import { getDb } from '@/server/db/client'

export const dynamic = 'force-dynamic'

/** GET /api/health — verifica que la app y la base de datos respondan. */
export async function GET() {
  try {
    const db = await getDb()
    await db.execute(sql`select 1`)
    return Response.json({ ok: true })
  } catch {
    return Response.json({ ok: false }, { status: 503 })
  }
}
