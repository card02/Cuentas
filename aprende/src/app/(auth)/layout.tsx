import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Logo } from '@/components/logo'
import { getCurrentUser } from '@/server/auth/current'

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect('/aprende')
  return (
    <main className="pt-safe pb-safe mx-auto flex min-h-dvh w-full max-w-md flex-col px-5">
      <header className="flex justify-center py-8">
        <Link href="/" aria-label="Ir al inicio">
          <Logo />
        </Link>
      </header>
      <div className="flex-1 pb-10">{children}</div>
    </main>
  )
}
