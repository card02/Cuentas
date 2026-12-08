'use client'

import { Button } from '@/components/ui/button'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <h1 className="text-3xl font-black">Algo salió mal</h1>
      <p className="text-muted-foreground">Ocurrió un error inesperado. Intenta de nuevo en un momento.</p>
      <Button size="lg" onClick={reset}>
        Reintentar
      </Button>
    </main>
  )
}
