import Link from 'next/link'
import { LogoMark } from '@/components/logo'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <LogoMark size={64} />
      <h1 className="text-3xl font-black">No encontramos esta página</h1>
      <p className="text-muted-foreground">Puede que el enlace esté mal escrito o que el contenido ya no exista.</p>
      <Button asChild size="lg">
        <Link href="/aprende">Ir a mis lecciones</Link>
      </Button>
    </main>
  )
}
