'use client'

import { CloudDownload, CloudOff, LoaderCircle, RefreshCw, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { type ApiError, api } from '@/lib/api-client'
import { type StoredTopic, deleteTopic, getTopic, lessonImages, offlineSupported, saveTopic } from '@/lib/offline-store'

async function download(slug: string, userId: string) {
  const data = await api<Omit<StoredTopic, 'savedAt' | 'userId'>>(`/api/offline/topics/${slug}`)
  // Pedir las imágenes una vez basta: el service worker las guarda.
  await Promise.all(lessonImages(data.lessons).map((src) => fetch(src).catch(() => null)))
  const stored: StoredTopic = { ...data, savedAt: new Date().toISOString(), userId }
  await saveTopic(stored)
  return stored
}

/** "Descargar para usar sin conexión" en la página de un tema. */
export function DownloadTopic({ slug, userId }: { slug: string; userId: string }) {
  const [state, setState] = useState<'checking' | 'none' | 'saved' | 'unsupported'>('checking')
  const [busy, setBusy] = useState<null | 'download' | 'remove'>(null)

  useEffect(() => {
    if (!offlineSupported() || !('serviceWorker' in navigator)) {
      setState('unsupported')
      return
    }
    getTopic(slug)
      .then((t) => {
        if (!t || t.userId !== userId) return setState('none')
        setState('saved')
        // Con conexión, la copia se actualiza sola (nuevas lecciones, avance).
        if (navigator.onLine) void download(slug, userId).catch(() => {})
      })
      .catch(() => setState('unsupported'))
  }, [slug, userId])

  async function onDownload() {
    setBusy('download')
    try {
      await download(slug, userId)
      setState('saved')
      toast.success('Listo: puedes practicar este tema sin conexión')
    } catch (err) {
      toast.error((err as ApiError).message ?? 'No se pudo descargar')
    } finally {
      setBusy(null)
    }
  }

  async function onRemove() {
    setBusy('remove')
    try {
      await deleteTopic(slug)
      setState('none')
      toast.success('Quitamos la descarga de este tema')
    } finally {
      setBusy(null)
    }
  }

  if (state === 'checking' || state === 'unsupported') return null

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-3xl border-2 bg-card p-3 pl-4" data-testid="offline-topic">
      {state === 'saved' ? <CloudOff className="size-6 shrink-0 text-success" /> : <CloudDownload className="size-6 shrink-0 text-primary" />}
      <div className="min-w-0 flex-1">
        <p className="font-extrabold">{state === 'saved' ? 'Disponible sin conexión' : 'Practica sin internet'}</p>
        <p className="text-sm text-muted-foreground">
          {state === 'saved' ? (
            <>
              Ábrelo en{' '}
              <Link href="/sin-conexion" className="font-bold text-primary hover:underline">
                Sin conexión
              </Link>{' '}
              cuando no tengas internet.
            </>
          ) : (
            'Descarga sus lecciones a este teléfono.'
          )}
        </p>
      </div>
      {state === 'saved' ? (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" aria-label="Actualizar descarga" disabled={!!busy} onClick={() => void onDownload()}>
            {busy === 'download' ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}
          </Button>
          <Button variant="ghost" size="icon" className="text-danger" aria-label="Quitar descarga" disabled={!!busy} onClick={() => void onRemove()}>
            <Trash2 />
          </Button>
        </div>
      ) : (
        <Button variant="outline" size="sm" disabled={!!busy} onClick={() => void onDownload()}>
          {busy === 'download' && <LoaderCircle className="animate-spin" />} Descargar
        </Button>
      )}
    </div>
  )
}
