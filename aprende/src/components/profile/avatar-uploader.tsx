'use client'

import { Camera, LoaderCircle, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { UserAvatar } from '@/components/user-avatar'
import { ApiError, api } from '@/lib/api-client'

const SIZE = 320

async function loadImage(file: File): Promise<CanvasImageSource & { width: number; height: number }> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file)
    } catch {
      /* se intenta con <img> */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Recorta al centro en cuadrado y reduce a 320×320 antes de subir (así pesa unos pocos KB). */
async function toSquare(file: File): Promise<Blob> {
  const img = await loadImage(file)
  const side = Math.min(img.width, img.height)
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
  const encode = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q))
  const webp = await encode('image/webp', 0.86)
  if (webp && webp.type === 'image/webp') return webp
  const jpeg = await encode('image/jpeg', 0.88)
  if (!jpeg) throw new Error('encode')
  return jpeg
}

export function AvatarUploader({ user }: { user: { id: string; displayName: string; avatarUpdatedAt: Date | string | null } }) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function onFile(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Elige una imagen (JPG, PNG o WebP).')
    if (file.size > 20 * 1024 * 1024) return toast.error('La imagen es demasiado grande (máximo 20 MB).')
    setBusy(true)
    try {
      const blob = await toSquare(file)
      await api('/api/me/avatar', { method: 'PUT', raw: blob })
      toast.success('¡Foto de perfil actualizada!')
      router.refresh()
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'No se pudo leer la imagen. Prueba con otra foto.')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  async function remove() {
    setBusy(true)
    try {
      await api('/api/me/avatar', { method: 'DELETE' })
      toast.success('Foto eliminada')
      router.refresh()
    } catch (err) {
      toast.error((err as ApiError).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        className="relative rounded-full ring-4 ring-background"
        aria-label="Cambiar foto de perfil"
      >
        <UserAvatar user={user} size={112} />
        <span className="absolute right-0 bottom-0 grid size-10 place-items-center rounded-full border-4 border-card bg-primary text-primary-foreground">
          {busy ? <LoaderCircle className="size-5 animate-spin" /> : <Camera className="size-5" />}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => void onFile(e.target.files?.[0])}
        tabIndex={-1}
        aria-hidden
      />
      {user.avatarUpdatedAt && (
        <button
          type="button"
          onClick={() => void remove()}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-bold text-muted-foreground hover:text-danger"
        >
          <Trash2 className="size-4" /> Quitar foto
        </button>
      )}
    </div>
  )
}
