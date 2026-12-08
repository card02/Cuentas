'use client'

import { ArrowDown, ArrowUp, LoaderCircle, Pencil } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field, Input, Textarea } from '@/components/ui/input'
import { type ApiError, api } from '@/lib/api-client'
import { cn, plural } from '@/lib/utils'

type Row = { id: string; title: string; summary: string; published: boolean; source: string; steps: number; inCode: boolean }

export function LessonList({ lessons }: { lessons: Row[] }) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)

  async function act(key: string, fn: () => Promise<unknown>, ok?: string) {
    setBusy(key)
    try {
      await fn()
      if (ok) toast.success(ok)
      router.refresh()
    } catch (err) {
      toast.error((err as ApiError).message)
    } finally {
      setBusy(null)
    }
  }

  if (!lessons.length) return <p className="rounded-2xl bg-muted p-4 text-center font-semibold text-muted-foreground">Todavía no hay lecciones.</p>

  return (
    <ol className="grid gap-2" data-testid="admin-lessons">
      {lessons.map((l, i) => (
        <li key={l.id} className="flex items-center gap-2 rounded-2xl border-2 bg-card p-2 pl-3">
          <span className="w-6 shrink-0 text-center font-black text-muted-foreground tabular-nums">{i + 1}</span>
          <Link href={`/admin/lecciones/${encodeURIComponent(l.id)}`} className="min-w-0 flex-1 py-1 hover:underline">
            <span className="flex items-center gap-2">
              <span className="truncate font-extrabold">{l.title}</span>
            </span>
            <span className="flex flex-wrap items-center gap-x-2 text-xs font-bold text-muted-foreground">
              <span
                className={cn(
                  'rounded-full px-2 py-0.5',
                  l.published ? 'bg-success-soft text-success-strong' : 'bg-streak/15 text-streak',
                )}
              >
                {l.published ? 'Publicada' : 'Borrador'}
              </span>
              {plural(l.steps, 'paso', 'pasos')}
              {l.source === 'editor' && <span>· editada</span>}
            </span>
          </Link>
          <div className="flex shrink-0 items-center">
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Subir «${l.title}»`}
              disabled={i === 0 || !!busy}
              onClick={() => void act(`${l.id}:up`, () => api(`/api/admin/lessons/${encodeURIComponent(l.id)}/move`, { body: { direction: 'up' } }))}
            >
              {busy === `${l.id}:up` ? <LoaderCircle className="animate-spin" /> : <ArrowUp />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Bajar «${l.title}»`}
              disabled={i === lessons.length - 1 || !!busy}
              onClick={() => void act(`${l.id}:down`, () => api(`/api/admin/lessons/${encodeURIComponent(l.id)}/move`, { body: { direction: 'down' } }))}
            >
              {busy === `${l.id}:down` ? <LoaderCircle className="animate-spin" /> : <ArrowDown />}
            </Button>
            <Button asChild variant="ghost" size="icon" aria-label={`Editar «${l.title}»`}>
              <Link href={`/admin/lecciones/${encodeURIComponent(l.id)}`}>
                <Pencil />
              </Link>
            </Button>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function NewLessonForm({ topicSlug }: { topicSlug: string }) {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)

  const toSlug = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setPending(true)
    setErrors({})
    try {
      const r = await api<{ id: string }>(`/api/admin/topics/${topicSlug}/lessons`, {
        body: {
          slug,
          title: f.get('title'),
          summary: f.get('summary'),
          xp: Number(f.get('xp')),
          minutes: Number(f.get('minutes')),
        },
      })
      toast.success('Lección creada')
      router.push(`/admin/lecciones/${encodeURIComponent(r.id)}`)
    } catch (err) {
      const e = err as ApiError
      setErrors(e.fields)
      toast.error(e.message)
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Field label="Título" htmlFor="l-title" error={errors.title}>
        <Input
          id="l-title"
          name="title"
          maxLength={60}
          onChange={(e) => {
            if (!slugTouched) setSlug(toSlug(e.target.value))
          }}
        />
      </Field>
      <Field label="Identificador" htmlFor="l-slug" error={errors.slug} hint="Se usa en la dirección de la lección. No se puede cambiar después.">
        <Input
          id="l-slug"
          value={slug}
          maxLength={40}
          autoCapitalize="none"
          onChange={(e) => {
            setSlugTouched(true)
            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
          }}
        />
      </Field>
      <Field label="Resumen" htmlFor="l-summary" error={errors.summary}>
        <Textarea id="l-summary" name="summary" maxLength={200} className="min-h-20" />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="XP" htmlFor="l-xp" error={errors.xp}>
          <Input id="l-xp" name="xp" type="number" inputMode="numeric" min={5} max={50} defaultValue={10} />
        </Field>
        <Field label="Minutos" htmlFor="l-minutes" error={errors.minutes}>
          <Input id="l-minutes" name="minutes" type="number" inputMode="numeric" min={1} max={30} defaultValue={5} />
        </Field>
      </div>
      <Button type="submit" disabled={pending} className="w-full sm:w-auto sm:justify-self-start">
        {pending && <LoaderCircle className="animate-spin" />} Crear lección
      </Button>
    </form>
  )
}
