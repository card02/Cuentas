import type { StepData } from './steps'

/**
 * Lo que la app guarda en el teléfono para funcionar sin conexión (IndexedDB):
 * - `topics`: temas descargados con todas sus lecciones;
 * - `queue`: lecciones terminadas sin internet, que se envían al volver la conexión.
 */

export type OfflineLesson = {
  id: string
  title: string
  summary: string
  xp: number
  minutes: number
  status: 'completed' | 'current' | 'locked'
  steps: { id: string; data: StepData }[]
}

export type StoredTopic = {
  topic: { slug: string; title: string; tagline: string; icon: string; color: string }
  lessons: OfflineLesson[]
  savedAt: string
  /** Usuario dueño de la descarga: en un teléfono compartido no se mezclan avances. */
  userId: string
}

export type QueuedResult = {
  key?: number
  userId: string
  lessonId: string
  topicSlug: string
  answers: Record<string, unknown>
  durationSec: number
  completedAt: string
}

const DB_NAME = 'aprende-offline'
const DB_VERSION = 1

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('topics')) db.createObjectStore('topics', { keyPath: 'topic.slug' })
      if (!db.objectStoreNames.contains('queue')) db.createObjectStore('queue', { keyPath: 'key', autoIncrement: true })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(store: 'topics' | 'queue', mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(store, mode)
      const req = fn(tx.objectStore(store))
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

export const offlineSupported = () => typeof indexedDB !== 'undefined'

export const saveTopic = (t: StoredTopic) => run('topics', 'readwrite', (s) => s.put(t))
export const getTopic = (slug: string) => run<StoredTopic | undefined>('topics', 'readonly', (s) => s.get(slug))
export const listTopics = () => run<StoredTopic[]>('topics', 'readonly', (s) => s.getAll())
export const deleteTopic = (slug: string) => run('topics', 'readwrite', (s) => s.delete(slug))

export const enqueueResult = (r: QueuedResult) => run('queue', 'readwrite', (s) => s.add(r))
export const listQueue = () => run<QueuedResult[]>('queue', 'readonly', (s) => s.getAll())
export const removeQueued = (key: number) => run('queue', 'readwrite', (s) => s.delete(key))

/**
 * Qué lecciones se pueden abrir sin conexión: las que ya estaban disponibles al descargar,
 * y la siguiente de cada una que se termine (aunque todavía no se haya sincronizado).
 */
export function offlineStatuses(lessons: OfflineLesson[], finishedOffline: Set<string>) {
  let unlockNext = false
  return lessons.map((l) => {
    const done = l.status === 'completed' || finishedOffline.has(l.id)
    const open = done || l.status === 'current' || unlockNext
    unlockNext = done
    return done ? ('completed' as const) : open ? ('current' as const) : ('locked' as const)
  })
}

/** Imágenes de las lecciones, para pedirlas una vez y que el service worker las guarde. */
export function lessonImages(lessons: OfflineLesson[]) {
  const srcs = new Set<string>()
  for (const l of lessons) for (const s of l.steps) if ('image' in s.data && s.data.image) srcs.add(s.data.image.src)
  return [...srcs]
}
