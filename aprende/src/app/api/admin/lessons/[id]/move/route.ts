import { z } from 'zod'
import { adminRoute, json, readJson } from '@/server/http'
import { moveLesson } from '@/server/services/admin'

/** POST /api/admin/lessons/:id/move — { direction: 'up' | 'down' } */
export const POST = adminRoute<{ id: string }>(async (req, { params }) => {
  const { id } = await params
  const { direction } = await readJson(req, z.object({ direction: z.enum(['up', 'down']) }))
  return json(await moveLesson(id, direction))
})
