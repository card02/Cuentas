import { ArrowLeft, Images, PencilRuler } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/server/auth/current'

export const metadata: Metadata = { title: { default: 'Editor de contenido', template: '%s · Editor' }, robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin()
  return (
    <div className="min-h-dvh">
      <header className="pt-safe sticky top-0 z-30 border-b-2 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center gap-2 px-4">
          <Link href="/perfil" className="grid size-10 place-items-center rounded-xl hover:bg-muted" aria-label="Volver a la app">
            <ArrowLeft className="size-6" />
          </Link>
          <Link href="/admin" className="inline-flex min-w-0 items-center gap-2 font-black">
            <PencilRuler className="size-5 shrink-0 text-primary" />
            <span className="truncate">Editor de contenido</span>
          </Link>
          <Link href="/admin/imagenes" className="ml-auto inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-extrabold hover:bg-muted">
            <Images className="size-4" /> Imágenes
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 pt-5 pb-24">{children}</main>
    </div>
  )
}
