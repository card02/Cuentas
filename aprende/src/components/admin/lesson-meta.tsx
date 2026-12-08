'use client'

import { Eye, EyeOff, LoaderCircle, Play, RotateCcw, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/input'
import { type ApiError, api } from '@/lib/api-client'

type Meta = { id: string; title: string; summary: string; xp: number; minutes: number }

export function LessonMetaForm({ lesson }: { lesson: Meta }) {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setPending(true)
    setErrors({})
    try {
      await api(`/api/admin/lessons/${encodeURIComponent(lesson.id)}`, {
        method: 'PATCH',
        body: { title: f.get('title'), summary: f.get('summary'), xp: Number(f.get('xp')), minutes: Number(f.get('minutes')) },
      })
      toast.success('Lección guardada')
      router.refresh()
    } catch (err) {
      const e = err as ApiError
      setErrors(e.fields)
      toast.error(e.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Field label="Título" htmlFor="m-title" error={errors.title}>
        <Input id="m-title" name="title" defaultValue={lesson.title} maxLength={60} />
      </Field>
      <Field label="Resumen" htmlFor="m-summary" error={errors.summary}>
        <Textarea id="m-summary" name="summary" defaultValue={lesson.summary} maxLength={200} className="min-h-20" />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="XP" htmlFor="m-xp" error={errors.xp}>
          <Input id="m-xp" name="xp" type="number" inputMode="numeric" min={5} max={50} defaultValue={lesson.xp} />
        </Field>
        <Field label="Minutos" htmlFor="m-minutes" error={errors.minutes}>
          <Input id="m-minutes" name="minutes" type="number" inputMode="numeric" min={1} max={30} defaultValue={lesson.minutes} />
        </Field>
      </div>
      <Button type="submit" variant="outline" disabled={pending} className="w-full sm:w-auto sm:justify-self-start">
        {pending && <LoaderCircle className="animate-spin" />} Guardar datos
      </Button>
    </form>
  )
}

/** Publicar / pasar a borrador, vista previa, restaurar del código y borrar. */
export function LessonActions({
  lesson,
  inCode,
  topicSlug,
}: {
  lesson: { id: string; published: boolean; source: string }
  inCode: boolean
  topicSlug: string
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<null | 'restore' | 'delete'>(null)
  const url = `/api/admin/lessons/${encodeURIComponent(lesson.id)}`

  async function act(key: string, fn: () => Promise<unknown>, ok: string, after?: () => void) {
    setBusy(key)
    try {
      await fn()
      toast.success(ok)
      setConfirm(null)
      if (after) after()
      else router.refresh()
    } catch (err) {
      toast.error((err as ApiError).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-3xl border-2 bg-card p-3">
      <span
        className={
          lesson.published
            ? 'rounded-full bg-success-soft px-3 py-1 text-sm font-black text-success-strong'
            : 'rounded-full bg-streak/15 px-3 py-1 text-sm font-black text-streak'
        }
        data-testid="lesson-status"
      >
        {lesson.published ? 'Publicada' : 'Borrador'}
      </span>
      <div className="ml-auto flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={`/admin/lecciones/${encodeURIComponent(lesson.id)}/vista-previa`}>
            <Play /> Vista previa
          </Link>
        </Button>
        {lesson.published ? (
          <Button
            variant="outline"
            size="sm"
            disabled={!!busy}
            onClick={() => void act('pub', () => api(url, { method: 'PATCH', body: { published: false } }), 'La lección pasó a borrador')}
          >
            {busy === 'pub' ? <LoaderCircle className="animate-spin" /> : <EyeOff />} Pasar a borrador
          </Button>
        ) : (
          <Button
            variant="success"
            size="sm"
            disabled={!!busy}
            onClick={() => void act('pub', () => api(url, { method: 'PATCH', body: { published: true } }), '¡Lección publicada!')}
          >
            {busy === 'pub' ? <LoaderCircle className="animate-spin" /> : <Eye />} Publicar
          </Button>
        )}
        {inCode && lesson.source === 'editor' && (
          <Button variant="outline" size="sm" disabled={!!busy} onClick={() => setConfirm('restore')}>
            <RotateCcw /> Restaurar original
          </Button>
        )}
        {!inCode && (
          <Button variant="outline" size="sm" className="text-danger" disabled={!!busy} onClick={() => setConfirm('delete')}>
            <Trash2 /> Borrar
          </Button>
        )}
      </div>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogTitle>{confirm === 'restore' ? '¿Restaurar la versión original?' : '¿Borrar esta lección?'}</DialogTitle>
          <DialogDescription>
            {confirm === 'restore'
              ? 'Se pierden los cambios hechos en el editor (título, pasos y estado) y vuelve la versión incluida en la app.'
              : 'No se puede deshacer. Si alguien ya la practicó no se podrá borrar: pásala a borrador.'}
          </DialogDescription>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <DialogClose asChild>
              <Button variant="outline">Cancelar</Button>
            </DialogClose>
            <Button
              variant="danger"
              disabled={!!busy}
              onClick={() =>
                confirm === 'restore'
                  ? void act('restore', () => api(`${url}/restore`, { method: 'POST' }), 'Lección restaurada')
                  : void act('delete', () => api(url, { method: 'DELETE' }), 'Lección borrada', () => router.replace(`/admin/temas/${topicSlug}`))
              }
            >
              {busy && <LoaderCircle className="animate-spin" />}
              {confirm === 'restore' ? 'Restaurar' : 'Borrar'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
