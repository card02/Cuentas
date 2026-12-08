/**
 * Repetición espaciada (sistema Leitner). Cada ejercicio respondido vive en una "caja":
 * con cada acierto sube de caja y vuelve a aparecer cada vez más tarde; con un error
 * baja a la caja 0 y aparece en el siguiente repaso.
 */

/** Días hasta el próximo repaso según la caja (0 = ahora mismo). */
export const REVIEW_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const
export const MAX_BOX = REVIEW_INTERVAL_DAYS.length - 1

/** Cuántos ejercicios tiene una sesión de repaso. */
export const REVIEW_SESSION_SIZE = 10

const DAY = 24 * 60 * 60 * 1000

export function nextReview(prevBox: number | null, ok: boolean, now: Date) {
  const box = ok ? Math.min((prevBox ?? 0) + 1, MAX_BOX) : 0
  return { box, dueAt: new Date(now.getTime() + REVIEW_INTERVAL_DAYS[box]! * DAY) }
}

/** XP de una sesión de repaso: 1 por acierto al primer intento y 3 extra si fue perfecta. */
export function reviewXp(correct: number, total: number) {
  if (total === 0) return 0
  return correct + (correct === total && total >= 3 ? 3 : 0)
}
