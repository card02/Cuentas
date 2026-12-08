import type { Metadata } from 'next'
import { RegisterForm } from '@/components/auth/register-form'
import { googleEnabled } from '@/server/auth/google'

export const metadata: Metadata = { title: 'Crear cuenta' }

export default function RegisterPage() {
  return <RegisterForm google={googleEnabled()} />
}
