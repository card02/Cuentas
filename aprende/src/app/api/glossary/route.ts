import { authedRoute, json } from '@/server/http'
import { getGlossary } from '@/server/services/content'

/** GET /api/glossary — todas las tarjetas de concepto. */
export const GET = authedRoute(async () => json({ items: await getGlossary() }))
