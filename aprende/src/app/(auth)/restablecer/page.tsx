import type { Metadata } from 'next'
import Link from 'next/link'
import { ResetForm } from '@/components/auth/reset-form'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = { title: 'Nueva contraseña', referrer: 'no-referrer' }

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  if (!token) {
    return (
      <div className="grid gap-4 text-center">
        <h1 className="text-2xl font-black">Enlace incompleto</h1>
        <p className="text-muted-foreground">Abre el enlace completo del correo o pide uno nuevo.</p>
        <Button asChild>
          <Link href="/olvide">Pedir un enlace</Link>
        </Button>
      </div>
    )
  }
  return <ResetForm token={token} />
}
