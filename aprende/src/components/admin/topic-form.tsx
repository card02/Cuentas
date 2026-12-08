'use client'

import { LoaderCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { TopicIcon } from '@/components/topic-icon'
import { Button } from '@/components/ui/button'
import { Field, Input, Textarea } from '@/components/ui/input'
import { type ApiError, api } from '@/lib/api-client'
import { TOPIC_ICONS } from '@/lib/topic-icons'
import { cn } from '@/lib/utils'

export type TopicValues = {
  slug: string
  areaSlug: string
  title: string
  tagline: string
  description: string
  icon: string
  color: string
  published: boolean
}

const COLORS = ['#f2c811', '#2563eb', '#0f766e', '#16a34a', '#db2777', '#7c3aed', '#ea580c', '#0891b2', '#475569']

/** Crea un tema (sin `topic`) o edita uno existente. */
export function TopicForm({ areas, topic }: { areas: { slug: string; title: string }[]; topic?: TopicValues }) {
  const router = useRouter()
  const editing = !!topic
  const [values, setValues] = useState<TopicValues>(
    topic ?? { slug: '', areaSlug: areas[0]?.slug ?? '', title: '', tagline: '', description: '', icon: 'book', color: COLORS[2]!, published: true },
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const set = <K extends keyof TopicValues>(k: K, v: TopicValues[K]) => setValues((s) => ({ ...s, [k]: v }))

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    setErrors({})
    try {
      if (editing) {
        const { slug: _s, ...rest } = values
        await api(`/api/admin/topics/${topic.slug}`, { method: 'PATCH', body: rest })
        toast.success('Tema guardado')
        router.refresh()
      } else {
        const r = await api<{ slug: string }>('/api/admin/topics', { body: values })
        toast.success('Tema creado: ahora agrégale lecciones')
        router.push(`/admin/temas/${r.slug}`)
      }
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
      <div className="flex items-center gap-3 rounded-2xl bg-muted p-3">
        <TopicIcon icon={values.icon} color={values.color} size={48} />
        <div className="min-w-0">
          <p className="truncate font-extrabold">{values.title || 'Nombre del tema'}</p>
          <p className="truncate text-sm text-muted-foreground">{values.tagline || 'Frase corta'}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Título" htmlFor="t-title" error={errors.title}>
          <Input id="t-title" value={values.title} maxLength={40} onChange={(e) => set('title', e.target.value)} />
        </Field>
        {!editing && (
          <Field label="Identificador (para la dirección)" htmlFor="t-slug" error={errors.slug} hint="Ej.: excel. No se puede cambiar después.">
            <Input
              id="t-slug"
              value={values.slug}
              maxLength={30}
              autoCapitalize="none"
              onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
            />
          </Field>
        )}
        <Field label="Área" htmlFor="t-area" error={errors.areaSlug}>
          <select
            id="t-area"
            value={values.areaSlug}
            onChange={(e) => set('areaSlug', e.target.value)}
            className="h-12 rounded-xl border-2 border-input bg-card px-3 text-base"
          >
            {areas.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.title}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Frase corta" htmlFor="t-tagline" error={errors.tagline}>
        <Input id="t-tagline" value={values.tagline} maxLength={80} onChange={(e) => set('tagline', e.target.value)} />
      </Field>
      <Field label="Descripción" htmlFor="t-description" error={errors.description}>
        <Textarea id="t-description" value={values.description} maxLength={400} onChange={(e) => set('description', e.target.value)} />
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-bold">Icono</legend>
        <div className="flex flex-wrap gap-2">
          {Object.keys(TOPIC_ICONS).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => set('icon', name)}
              aria-pressed={values.icon === name}
              aria-label={`Icono ${name}`}
              className={cn('rounded-2xl border-2 p-0.5', values.icon === name ? 'border-primary' : 'border-transparent')}
            >
              <TopicIcon icon={name} color={values.color} size={40} />
            </button>
          ))}
        </div>
        {errors.icon && <p className="text-sm font-semibold text-danger">{errors.icon}</p>}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-bold">Color</legend>
        <div className="flex flex-wrap items-center gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => set('color', c)}
              aria-pressed={values.color === c}
              aria-label={`Color ${c}`}
              className={cn('size-9 rounded-full border-4', values.color === c ? 'border-foreground' : 'border-transparent')}
              style={{ backgroundColor: c }}
            />
          ))}
          <input
            type="color"
            value={values.color}
            onChange={(e) => set('color', e.target.value)}
            className="size-9 cursor-pointer rounded-full border-2 bg-card"
            aria-label="Otro color"
          />
        </div>
        {errors.color && <p className="text-sm font-semibold text-danger">{errors.color}</p>}
      </fieldset>

      <label className="flex items-center gap-3 font-bold">
        <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={values.published} onChange={(e) => set('published', e.target.checked)} />
        Visible en la app
      </label>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto sm:justify-self-start">
        {pending && <LoaderCircle className="animate-spin" />}
        {editing ? 'Guardar tema' : 'Crear tema'}
      </Button>
    </form>
  )
}
