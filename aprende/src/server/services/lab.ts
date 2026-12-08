import { and, eq, sql } from 'drizzle-orm'
import { LAB_CHALLENGES, getChallenge } from '@content/lab/challenges'
import { getDb } from '../db/client'
import { labSolutions } from '../db/schema'
import { HttpError } from '../errors'
import { type PracticeOutcome, type UserPrefs, practiceOutcome } from './practice'
import { getStats } from './stats'

/** Retos resueltos por la persona: id del reto → fecha. */
export async function getLabProgress(userId: string) {
  const db = await getDb()
  const rows = await db
    .select({ id: labSolutions.challengeId, solvedAt: labSolutions.solvedAt })
    .from(labSolutions)
    .where(eq(labSolutions.userId, userId))
  const valid = new Set(LAB_CHALLENGES.map((c) => c.id))
  const solved: Record<string, string> = {}
  for (const r of rows) if (valid.has(r.id)) solved[r.id] = r.solvedAt.toISOString()
  return { solved, solvedCount: Object.keys(solved).length, total: LAB_CHALLENGES.length }
}

export type LabResult = PracticeOutcome & { kind: 'lab'; xp: number; firstTime: boolean; solvedCount: number; total: number }

/**
 * Registra un reto resuelto. La consulta se califica en el navegador (ahí corre la base);
 * el servidor guarda la solución y da el XP solo la primera vez.
 */
export async function solveChallenge(
  user: UserPrefs,
  challengeId: string,
  input: { query: string; attempts: number },
): Promise<LabResult> {
  const challenge = getChallenge(challengeId)
  if (!challenge) throw new HttpError(404, 'Reto no encontrado')
  const db = await getDb()
  const before = await getStats(user.id, user)
  const inserted = await db
    .insert(labSolutions)
    .values({ userId: user.id, challengeId, xp: challenge.xp, attempts: input.attempts, query: input.query })
    .onConflictDoNothing()
    .returning({ id: labSolutions.challengeId })
  const firstTime = inserted.length > 0
  if (!firstTime) {
    // Ya estaba resuelto: guarda la consulta más reciente, sin XP nuevo.
    await db
      .update(labSolutions)
      .set({ query: input.query, attempts: sql`${labSolutions.attempts} + ${input.attempts}` })
      .where(and(eq(labSolutions.userId, user.id), eq(labSolutions.challengeId, challengeId)))
  }
  const outcome = await practiceOutcome(user, before)
  const progress = await getLabProgress(user.id)
  return {
    kind: 'lab',
    xp: firstTime ? challenge.xp : 0,
    firstTime,
    solvedCount: progress.solvedCount,
    total: progress.total,
    ...outcome,
  }
}
