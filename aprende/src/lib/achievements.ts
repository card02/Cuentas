/**
 * Logros. Cada uno mide una métrica del usuario y se desbloquea al llegar a su meta.
 * Para agregar uno nuevo basta con sumarlo a la lista: se evalúa solo (también para
 * quienes ya cumplían la meta antes de que existiera).
 */

export type AchievementMetrics = {
  lessonsCompleted: number
  perfectLessons: number
  bestStreak: number
  topicsCompleted: number
  totalTopics: number
  totalXp: number
  level: number
  labSolved: number
  labTotal: number
  reviewSessions: number
}

export type AchievementIcon = 'footprints' | 'sparkles' | 'flame' | 'trophy' | 'gem' | 'database' | 'repeat' | 'crown' | 'star'

export type AchievementDef = {
  id: string
  title: string
  description: string
  icon: AchievementIcon
  color: string
  metric: keyof AchievementMetrics
  goal: number | ((m: AchievementMetrics) => number)
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'primer-paso', title: 'Primer paso', description: 'Completa tu primera lección.', icon: 'footprints', color: '#7c5cf0', metric: 'lessonsCompleted', goal: 1 },
  { id: 'sin-errores', title: 'Sin errores', description: 'Termina una lección sin fallar ningún ejercicio.', icon: 'sparkles', color: '#16a34a', metric: 'perfectLessons', goal: 1 },
  { id: 'perfeccionista', title: 'Perfeccionista', description: 'Logra 10 lecciones perfectas.', icon: 'sparkles', color: '#15803d', metric: 'perfectLessons', goal: 10 },
  { id: 'racha-3', title: 'En marcha', description: 'Practica 3 días seguidos.', icon: 'flame', color: '#f97316', metric: 'bestStreak', goal: 3 },
  { id: 'racha-7', title: 'Semana completa', description: 'Mantén una racha de 7 días.', icon: 'flame', color: '#ea580c', metric: 'bestStreak', goal: 7 },
  { id: 'racha-30', title: 'Imparable', description: 'Mantén una racha de 30 días.', icon: 'flame', color: '#c2410c', metric: 'bestStreak', goal: 30 },
  { id: 'lecciones-10', title: 'Aprendiz constante', description: 'Completa 10 lecciones distintas.', icon: 'star', color: '#0891b2', metric: 'lessonsCompleted', goal: 10 },
  { id: 'tema-completo', title: 'Tema dominado', description: 'Completa todas las lecciones de un tema.', icon: 'trophy', color: '#d97706', metric: 'topicsCompleted', goal: 1 },
  {
    id: 'todos-los-temas',
    title: 'Maestría total',
    description: 'Completa todos los temas disponibles.',
    icon: 'crown',
    color: '#b45309',
    metric: 'topicsCompleted',
    goal: (m) => Math.max(m.totalTopics, 1),
  },
  { id: 'xp-100', title: 'Cien de XP', description: 'Acumula 100 XP.', icon: 'gem', color: '#eab308', metric: 'totalXp', goal: 100 },
  { id: 'xp-500', title: 'Coleccionista', description: 'Acumula 500 XP.', icon: 'gem', color: '#ca8a04', metric: 'totalXp', goal: 500 },
  { id: 'nivel-5', title: 'Nivel 5', description: 'Llega al nivel 5.', icon: 'crown', color: '#7c3aed', metric: 'level', goal: 5 },
  { id: 'sql-1', title: 'Primera consulta', description: 'Resuelve tu primer reto del laboratorio SQL.', icon: 'database', color: '#059669', metric: 'labSolved', goal: 1 },
  { id: 'sql-10', title: 'Analista SQL', description: 'Resuelve 10 retos del laboratorio SQL.', icon: 'database', color: '#047857', metric: 'labSolved', goal: 10 },
  {
    id: 'sql-todos',
    title: 'Maestro del SQL',
    description: 'Resuelve todos los retos del laboratorio SQL.',
    icon: 'database',
    color: '#065f46',
    metric: 'labSolved',
    goal: (m) => Math.max(m.labTotal, 1),
  },
  { id: 'repaso-1', title: 'Buena memoria', description: 'Termina tu primera sesión de repaso.', icon: 'repeat', color: '#db2777', metric: 'reviewSessions', goal: 1 },
  { id: 'repaso-10', title: 'Memoria de elefante', description: 'Termina 10 sesiones de repaso.', icon: 'repeat', color: '#be185d', metric: 'reviewSessions', goal: 10 },
]

export function achievementGoal(def: AchievementDef, m: AchievementMetrics) {
  return typeof def.goal === 'function' ? def.goal(m) : def.goal
}

export function achievementProgress(def: AchievementDef, m: AchievementMetrics) {
  const goal = achievementGoal(def, m)
  const current = Math.min(m[def.metric], goal)
  return { current, goal, reached: m[def.metric] >= goal }
}

export function getAchievement(id: string) {
  return ACHIEVEMENTS.find((a) => a.id === id) ?? null
}

/** Datos de un logro que viajan a la interfaz (sin funciones). */
export type AchievementView = {
  id: string
  title: string
  description: string
  icon: AchievementIcon
  color: string
  current: number
  goal: number
  unlockedAt: string | null
}
