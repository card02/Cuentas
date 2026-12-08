'use client'

import { ChevronDown, Search } from 'lucide-react'
import Link from 'next/link'
import { useDeferredValue, useMemo, useState } from 'react'
import { CodeBlock } from '@/components/code-block'
import { Illustration } from '@/components/illustration'
import { RichText } from '@/components/rich-text'
import { TopicIcon } from '@/components/topic-icon'
import { Input } from '@/components/ui/input'
import type { ConceptStep } from '@/lib/steps'
import { cn } from '@/lib/utils'

type Item = {
  id: string
  data: ConceptStep
  lessonId: string
  lessonTitle: string
  topicSlug: string
  topicTitle: string
  topicColor: string
  topicIcon: string
}

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export function GlossaryList({ items }: { items: Item[] }) {
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const q = useDeferredValue(normalize(query.trim()))

  const topics = useMemo(() => {
    const seen = new Map<string, { slug: string; title: string; color: string; icon: string }>()
    for (const i of items) if (!seen.has(i.topicSlug)) seen.set(i.topicSlug, { slug: i.topicSlug, title: i.topicTitle, color: i.topicColor, icon: i.topicIcon })
    return [...seen.values()]
  }, [items])

  const filtered = items.filter(
    (i) => (!topic || i.topicSlug === topic) && (!q || normalize(`${i.data.title} ${i.data.body} ${i.topicTitle}`).includes(q)),
  )

  return (
    <div className="grid gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscar un concepto (ej. JOIN, DAX, hooks)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-12"
          aria-label="Buscar en el glosario"
        />
      </div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={!topic} onClick={() => setTopic(null)}>
          Todos
        </Chip>
        {topics.map((t) => (
          <Chip key={t.slug} active={topic === t.slug} onClick={() => setTopic(topic === t.slug ? null : t.slug)} color={t.color}>
            {t.title}
          </Chip>
        ))}
      </div>

      <p className="text-sm font-bold text-muted-foreground">
        {filtered.length} {filtered.length === 1 ? 'concepto' : 'conceptos'}
      </p>

      <ul className="grid gap-3">
        {filtered.map((i) => {
          const isOpen = open === i.id
          return (
            <li key={i.id} className="overflow-hidden rounded-3xl border-2 bg-card">
              <button
                type="button"
                className="flex w-full items-center gap-3 p-4 text-left"
                onClick={() => setOpen(isOpen ? null : i.id)}
                aria-expanded={isOpen}
              >
                <TopicIcon icon={i.topicIcon} color={i.topicColor} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block leading-tight font-extrabold">{i.data.title}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {i.topicTitle} · {i.lessonTitle}
                  </span>
                </span>
                <ChevronDown className={cn('size-5 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <div className="grid gap-4 border-t-2 p-4 animate-pop">
                  {i.data.image && <Illustration image={i.data.image} />}
                  <RichText text={i.data.body} />
                  {i.data.code && <CodeBlock code={i.data.code.text} lang={i.data.code.lang} />}
                  <Link href={`/aprende/${i.topicSlug}`} className="text-sm font-extrabold text-primary hover:underline">
                    Ir al tema {i.topicTitle} →
                  </Link>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {filtered.length === 0 && <p className="py-10 text-center text-muted-foreground">No encontramos conceptos con esa búsqueda.</p>}
    </div>
  )
}

function Chip({
  active,
  onClick,
  color,
  children,
}: {
  active: boolean
  onClick: () => void
  color?: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'h-10 shrink-0 rounded-full border-2 px-4 text-sm font-extrabold whitespace-nowrap transition-colors',
        active ? 'border-transparent text-white' : 'bg-card text-muted-foreground hover:bg-muted',
      )}
      style={active ? { backgroundColor: color ?? 'var(--primary)' } : undefined}
    >
      {children}
    </button>
  )
}
