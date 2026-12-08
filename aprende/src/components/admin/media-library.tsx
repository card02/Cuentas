'use client'

import { Copy, LoaderCircle, Trash2, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { type ApiError, api } from '@/lib/api-client'

type Item = { id: string; src: string; name: string; mime: string; size: number; createdAt: string }

export function MediaLibrary({ items }: { items: Item[] }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<string | null>(null)

  async function upload(files: FileList) {
    setBusy('upload')
    try {
      for (const file of Array.from(files)) {
        await api('/api/admin/media', {
          raw: file,
          contentType: file.type || 'application/octet-stream',
          headers: { 'X-File-Name': encodeURIComponent(file.name) },
        })
      }
      toast.success(files.length === 1 ? 'Imagen subida' : 'Imágenes subidas')
      router.refresh()
    } catch (err) {
      toast.error((err as ApiError).message)
    } finally {
      setBusy(null)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function remove(id: string) {
    setBusy(id)
    try {
      await api(`/api/admin/media/${id}`, { method: 'DELETE' })
      toast.success('Imagen borrada')
      router.refresh()
    } catch (err) {
      toast.error((err as ApiError).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="grid gap-4">
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="sr-only"
        aria-label="Elegir imágenes"
        onChange={(e) => e.target.files?.length && void upload(e.target.files)}
      />
      <Button onClick={() => fileRef.current?.click()} disabled={busy === 'upload'} className="justify-self-start">
        {busy === 'upload' ? <LoaderCircle className="animate-spin" /> : <Upload />} Subir imágenes
      </Button>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-muted p-4 text-center font-semibold text-muted-foreground">Todavía no subes imágenes.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-2xl border-2 bg-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.src} alt="" className="aspect-video w-full bg-white object-contain" loading="lazy" />
              <div className="grid gap-1 p-2">
                <p className="truncate text-sm font-bold" title={m.name}>
                  {m.name}
                </p>
                <p className="text-xs text-muted-foreground">{Math.max(1, Math.round(m.size / 1024))} KB</p>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      void navigator.clipboard?.writeText(m.src)
                      toast.success('Dirección copiada')
                    }}
                  >
                    <Copy /> Copiar
                  </Button>
                  <Button variant="ghost" size="icon" className="text-danger" aria-label={`Borrar ${m.name}`} disabled={busy === m.id} onClick={() => void remove(m.id)}>
                    {busy === m.id ? <LoaderCircle className="animate-spin" /> : <Trash2 />}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
