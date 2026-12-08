import type { Metadata } from 'next'
import { GlossaryList } from '@/components/glossary-list'
import { requireUser } from '@/server/auth/current'
import { getGlossary } from '@/server/services/content'

export const metadata: Metadata = { title: 'Glosario' }

export default async function GlossaryPage() {
  await requireUser()
  const items = await getGlossary()
  return (
    <div className="grid gap-5">
      <header>
        <h1 className="text-2xl font-black sm:text-3xl">Glosario</h1>
        <p className="text-muted-foreground">Todos los conceptos de tus lecciones en un solo lugar.</p>
      </header>
      <GlossaryList items={items} />
    </div>
  )
}
