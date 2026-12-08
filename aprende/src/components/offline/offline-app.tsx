'use client'

import { CircleCheck, CloudOff, Lock, Play, RefreshCw, Wifi } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Logo } from '@/components/logo'
import { LessonPlayer } from '@/components/player/lesson-player'
import { TopicIcon } from '@/components/topic-icon'
import { Button } from '@/components/ui/button'
import {
  type OfflineLesson,
  type QueuedResult,
  type StoredTopic,
  enqueueResult,
  listQueue,
  listTopics,
  offlineStatuses,
  offlineSupported,
} from '@/lib/offline-store'
import { syncQueue } from '@/lib/offline-sync'
import { cn, plural } from '@/lib/utils'

/** Práctica sin conexión con las lecciones descargadas. Todo vive en el teléfono (IndexedDB). */
export function OfflineApp() {
  const [topics, setTopics] = useState<StoredTopic[] | null>(null)
  const [queue, setQueue] = useState<QueuedResult[]>([])
  const [online, setOnline] = useState(true)
  const [playing, setPlaying] = useState<{ topic: StoredTopic; lesson: OfflineLesson; run: number } | null>(null)
  const [leaving, setLeaving] = useState(false)

  const load = useCallback(async () => {
    if (!offlineSupported()) return setTopics([])
    const [t, q] = await Promise.all([listTopics(), listQueue()])
    setTopics(t.sort((a, b) => a.topic.title.localeCompare(b.topic.title, 'es')))
    setQueue(q)
  }, [])

  useEffect(() => {
    void load().catch(() => setTopics([]))
    const update = () => setOnline(navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [load])

  async function backToApp() {
    setLeaving(true)
    await syncQueue().catch(() => 0)
    window.location.href = '/aprende'
  }

  if (playing) {
    const { topic, lesson } = playing
    return (
      <LessonPlayer
        key={`${lesson.id}-${playing.run}`}
        kind="lesson"
        color={topic.topic.color}
        exitHref="/sin-conexion"
        steps={lesson.steps}
        local={{
          title: '¡Lección terminada!',
          note: online
            ? 'Se guardará en tu progreso al volver a la app.'
            : 'Se guardará en tu progreso (XP y racha) cuando vuelvas a tener conexión.',
          backHref: '/sin-conexion',
          backLabel: 'Volver a mis lecciones',
          onBack: () => {
            setPlaying(null)
            void load()
          },
          save: async ({ answers, durationSec }) => {
            await enqueueResult({
              userId: topic.userId,
              lessonId: lesson.id,
              topicSlug: topic.topic.slug,
              answers,
              durationSec,
              completedAt: new Date().toISOString(),
            })
          },
        }}
      />
    )
  }

  return (
    <main className="pt-safe pb-safe mx-auto grid w-full max-w-2xl gap-5 px-4 py-5">
      <header className="flex items-center justify-between gap-3">
        <Logo />
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-black',
            online ? 'bg-success-soft text-success-strong' : 'bg-muted text-muted-foreground',
          )}
          role="status"
        >
          {online ? <Wifi className="size-4" /> : <CloudOff className="size-4" />}
          {online ? 'Con conexión' : 'Sin conexión'}
        </span>
      </header>

      <div>
        <h1 className="text-3xl font-black">Practica sin internet</h1>
        <p className="mt-1 text-muted-foreground">
          {online
            ? 'Ya tienes conexión. Vuelve a la app para seguir con todo lo demás.'
            : 'Estas son las lecciones que descargaste. Tu avance se guarda en el teléfono y se sube al volver la conexión.'}
        </p>
      </div>

      {queue.length > 0 && (
        <p className="flex items-center gap-2 rounded-2xl bg-xp/15 p-3 font-bold" data-testid="offline-pending">
          <RefreshCw className="size-5 shrink-0" />
          {plural(queue.length, 'lección pendiente', 'lecciones pendientes')} de guardar en tu progreso.
        </p>
      )}

      {online && (
        <Button size="lg" onClick={() => void backToApp()} disabled={leaving}>
          {leaving && <RefreshCw className="animate-spin" />}
          Volver a la app
        </Button>
      )}

      {topics === null ? null : topics.length === 0 ? (
        <div className="grid gap-2 rounded-3xl border-2 bg-card p-5 text-center">
          <CloudOff className="mx-auto size-10 text-muted-foreground" />
          <p className="font-extrabold">Todavía no descargas lecciones</p>
          <p className="text-muted-foreground">Con internet, entra a un tema y pulsa «Descargar» para practicarlo aquí.</p>
        </div>
      ) : (
        topics.map((t) => {
          const finished = new Set(queue.filter((q) => q.topicSlug === t.topic.slug).map((q) => q.lessonId))
          const statuses = offlineStatuses(t.lessons, finished)
          return (
            <section key={t.topic.slug} className="grid gap-3 rounded-3xl border-2 bg-card p-4" data-testid="offline-topic-card">
              <div className="flex items-center gap-3">
                <TopicIcon icon={t.topic.icon} color={t.topic.color} size={44} />
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-black">{t.topic.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    Descargado el {new Date(t.savedAt).toLocaleDateString('es', { day: 'numeric', month: 'long' })}
                  </p>
                </div>
              </div>
              <ol className="grid gap-2">
                {t.lessons.map((l, i) => {
                  const status = statuses[i]!
                  const locked = status === 'locked'
                  return (
                    <li key={l.id}>
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => setPlaying({ topic: t, lesson: l, run: Date.now() })}
                        className="flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left enabled:hover:bg-muted disabled:opacity-60"
                      >
                        <span
                          className="grid size-10 shrink-0 place-items-center rounded-full text-white"
                          style={{ backgroundColor: locked ? 'var(--muted-foreground)' : t.topic.color }}
                        >
                          {status === 'completed' ? <CircleCheck className="size-5" /> : locked ? <Lock className="size-5" /> : <Play className="size-5" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-extrabold">{l.title}</span>
                          <span className="block truncate text-sm text-muted-foreground">
                            {finished.has(l.id) ? 'Hecha sin conexión' : locked ? 'Termina la anterior para abrirla' : `${l.minutes} min · ${l.xp} XP`}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </section>
          )
        })
      )}
    </main>
  )
}
