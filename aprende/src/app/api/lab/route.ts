import { LAB_CHALLENGES, LAB_LEVELS } from '@content/lab/challenges'
import { TIENDA_TABLES } from '@content/lab/tienda'
import { authedRoute, json } from '@/server/http'
import { getLabProgress } from '@/server/services/lab'

/** GET /api/lab — retos del laboratorio SQL, esquema de la tienda y retos resueltos. */
export const GET = authedRoute(async (_req, { user }) => {
  return json({ levels: LAB_LEVELS, challenges: LAB_CHALLENGES, tables: TIENDA_TABLES, ...(await getLabProgress(user.id)) })
})
