import { labSolveSchema } from '@/lib/validation'
import { authedRoute, json, readJson } from '@/server/http'
import { solveChallenge } from '@/server/services/lab'

/** POST /api/lab/:id/solve — registra un reto resuelto (XP solo la primera vez). */
export const POST = authedRoute<{ id: string }>(async (req, { user, params }) => {
  const { id } = await params
  const input = await readJson(req, labSolveSchema)
  return json(await solveChallenge(user, id, input))
})
