'use client'

import { LoaderCircle } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { ApiError, api } from '@/lib/api-client'
import { GOOGLE_ERRORS, GoogleButton, OrDivider } from './google-button'
import { PasswordInput } from './password-input'

export function LoginForm({ google, errorCode }: { google: boolean; errorCode?: string }) {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>((): Record<string, string> => {
    if (!errorCode) return {}
    return { form: GOOGLE_ERRORS[errorCode] ?? GOOGLE_ERRORS.google ?? 'No pudimos iniciar sesión.' }
  })
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPending(true)
    setErrors({})
    try {
      await api('/api/auth/login', {
        body: { identifier: form.get('identifier'), password: form.get('password') },
      })
      router.replace('/aprende')
      router.refresh()
    } catch (err) {
      const e = err as ApiError
      setErrors({ ...e.fields, form: e.message })
      setPending(false)
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-5" noValidate>
      <div className="text-center">
        <h1 className="text-3xl font-black">¡Hola de nuevo!</h1>
        <p className="mt-2 text-muted-foreground">Inicia sesión para seguir aprendiendo.</p>
      </div>
      {errors.form && (
        <p className="rounded-2xl bg-danger-soft p-4 text-center font-bold text-danger-strong" role="alert">
          {errors.form}
        </p>
      )}
      <Field label="Correo o usuario" htmlFor="identifier" error={errors.identifier}>
        <Input
          id="identifier"
          name="identifier"
          autoComplete="username"
          autoCapitalize="none"
          inputMode="email"
          required
          aria-invalid={!!errors.identifier}
        />
      </Field>
      <Field label="Contraseña" htmlFor="password" error={errors.password}>
        <PasswordInput id="password" name="password" autoComplete="current-password" required aria-invalid={!!errors.password} />
      </Field>
      <Link href="/olvide" className="-mt-2 justify-self-end text-sm font-extrabold text-primary hover:underline">
        ¿Olvidaste tu contraseña?
      </Link>
      <Button type="submit" size="lg" disabled={pending} className="mt-2 w-full">
        {pending && <LoaderCircle className="animate-spin" />}
        Iniciar sesión
      </Button>
      {google && (
        <>
          <OrDivider />
          <GoogleButton />
        </>
      )}
      <p className="text-center text-muted-foreground">
        ¿No tienes cuenta?{' '}
        <Link href="/registro" className="font-extrabold text-primary hover:underline">
          Crear cuenta
        </Link>
      </p>
    </form>
  )
}
