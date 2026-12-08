/** Reglas de XP, niveles y racha. Funciones puras (sin base de datos) para poder probarlas. */

export const PERFECT_BONUS_XP = 5

/** XP ganado al terminar una lección: la mitad base asegurada y el resto según la precisión. */
export function lessonXp(baseXp: number, correct: number, total: number): number {
  if (total <= 0) return baseXp
  const accuracy = Math.max(0, Math.min(1, correct / total))
  return Math.round(baseXp * (0.5 + 0.5 * accuracy)) + (correct === total ? PERFECT_BONUS_XP : 0)
}

export function accuracyPct(correct: number, total: number) {
  return total <= 0 ? 100 : Math.round((correct / total) * 100)
}

/** XP necesario para alcanzar el nivel `level` (nivel 1 = 0 XP, 2 = 50, 3 = 150, 4 = 300…). */
export function xpForLevel(level: number) {
  return 25 * level * (level - 1)
}

export function levelInfo(totalXp: number) {
  let level = 1
  while (totalXp >= xpForLevel(level + 1)) level++
  const from = xpForLevel(level)
  const to = xpForLevel(level + 1)
  return { level, from, to, inLevel: totalXp - from, needed: to - from, pct: Math.round(((totalXp - from) / (to - from)) * 100) }
}

/** Fecha local (AAAA-MM-DD) de un instante en una zona horaria. */
export function localDate(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
  } catch {
    return date.toISOString().slice(0, 10)
  }
}

function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * Racha: días seguidos con al menos una lección terminada.
 * Si hoy todavía no hay actividad pero ayer sí, la racha sigue viva (en riesgo).
 */
export function computeStreak(activeDates: Iterable<string>, today: string) {
  const days = new Set(activeDates)
  const activeToday = days.has(today)
  let cursor = activeToday ? today : addDays(today, -1)
  let current = 0
  while (days.has(cursor)) {
    current++
    cursor = addDays(cursor, -1)
  }

  let best = 0
  for (const d of days) {
    if (days.has(addDays(d, -1))) continue // solo empezar a contar en el primer día de cada racha
    let len = 0
    let c = d
    while (days.has(c)) {
      len++
      c = addDays(c, 1)
    }
    best = Math.max(best, len)
  }
  return { current, best, activeToday }
}

/** Los últimos `n` días (del más antiguo a hoy) con el XP ganado en cada uno. */
export function lastDays(xpByDate: Map<string, number>, today: string, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - (n - 1))
    return { date, xp: xpByDate.get(date) ?? 0 }
  })
}
