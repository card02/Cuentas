'use client'

import { LoaderCircle } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/input'
import { type ApiError, api } from '@/lib/api-client'
import { PasswordInput } from './password-input'

export function ResetForm({ token }: { token: string }) {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const password = String(f.get('password') ?? '')
    if (password !== f.get('confirm')) {
      setErrors({ confirm: 'Las contraseñas no coinciden' })
      return
    }
    setPending(true)
    setErrors({})
    try {
      await api('/api/auth/reset', { body: { token, password } })
      router.replace('/aprende')
      router.refresh()
    } catch (err) {
      const e = err as ApiError
      setErrors({ ...e.fields, ...(Object.keys(e.fields).length ? {} : { form: e.message }) })
      setPending(false)
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-5" noValidate>
      <div className="text-center">
        <h1 className="text-3xl font-black">Nueva contraseña</h1>
        <p className="mt-2 text-muted-foreground">Elige una contraseña de al menos 8 caracteres. Cerraremos tus otras sesiones.</p>
      </div>
      {errors.form && (
        <div className="grid gap-2 rounded-2xl bg-danger-soft p-4 text-center font-bold text-danger-strong" role="alert">
          <p>{errors.form}</p>
          <Link href="/olvide" className="underline">
            Pedir otro enlace
          </Link>
        </div>
      )}
      {errors.token && (
        <p className="rounded-2xl bg-danger-soft p-4 text-center font-bold text-danger-strong" role="alert">
          {errors.token}
        </p>
      )}
      <Field label="Nueva contraseña" htmlFor="password" error={errors.password} hint="Mínimo 8 caracteres.">
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={8} aria-invalid={!!errors.password} />
      </Field>
      <Field label="Repite la contraseña" htmlFor="confirm" error={errors.confirm}>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required minLength={8} aria-invalid={!!errors.confirm} />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending && <LoaderCircle className="animate-spin" />}
        Guardar y entrar
      </Button>
    </form>
  )
}
