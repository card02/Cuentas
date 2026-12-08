import { getTopic, listQueue, offlineSupported, removeQueued, saveTopic } from './offline-store'

let running = false

/** Marca la lección como terminada en la copia descargada (y abre la siguiente). */
async function markDone(topicSlug: string, lessonId: string) {
  const stored = await getTopic(topicSlug)
  if (!stored) return
  const i = stored.lessons.findIndex((l) => l.id === lessonId)
  if (i < 0) return
  stored.lessons[i]!.status = 'completed'
  const next = stored.lessons[i + 1]
  if (next?.status === 'locked') next.status = 'current'
  await saveTopic(stored)
}

/**
 * Envía al servidor las lecciones que se terminaron sin conexión, en el orden en que se hicieron.
 * Devuelve cuántas se registraron. Si falta sesión o red, las deja para la próxima vez.
 */
export async function syncQueue(): Promise<number> {
  if (running || typeof navigator === 'undefined' || !navigator.onLine || !offlineSupported()) return 0
  running = true
  try {
    const queue = await listQueue()
    if (!queue.length) return 0
    const me = await fetch('/api/me', { credentials: 'same-origin' })
    if (!me.ok) return 0
    const { user } = (await me.json()) as { user: { id: string } }
    let synced = 0
    for (const item of queue) {
      if (item.userId !== user.id) continue // de otra cuenta en este teléfono: espera a que esa persona entre
      let res: Response
      try {
        res = await fetch(`/api/lessons/${encodeURIComponent(item.lessonId)}/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ answers: item.answers, durationSec: item.durationSec, completedAt: item.completedAt }),
        })
      } catch {
        break // se cayó la red: se intenta después
      }
      if (res.status === 401 || res.status >= 500) break
      // Registrada, o imposible de registrar (lección borrada o bloqueada): sale de la cola.
      await removeQueued(item.key!)
      if (res.ok) {
        synced++
        await markDone(item.topicSlug, item.lessonId)
      }
    }
    return synced
  } finally {
    running = false
  }
}
