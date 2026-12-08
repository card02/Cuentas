import type { Metadata } from 'next'
import { LoginForm } from '@/components/auth/login-form'
import { googleEnabled } from '@/server/auth/google'

export const metadata: Metadata = { title: 'Iniciar sesión' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return <LoginForm google={googleEnabled()} errorCode={error} />
}
