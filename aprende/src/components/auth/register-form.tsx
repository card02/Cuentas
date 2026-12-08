'use client'

import { LoaderCircle } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { ApiError, api } from '@/lib/api-client'
import { GoogleButton, OrDivider } from './google-button'
import { PasswordInput } from './password-input'

/** Sugiere un usuario a partir del nombre: "Ana López" → "ana.lopez". */
function suggestUsername(name: string) {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 20)
}

export function RegisterForm({ google }: { google: boolean }) {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [username, setUsername] = useState('')
  const [touchedUsername, setTouchedUsername] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPending(true)
    setErrors({})
    try {
      await api('/api/auth/register', {
        body: {
          displayName: form.get('displayName'),
          username: form.get('username'),
          email: form.get('email'),
          password: form.get('password'),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
      })
      router.replace('/aprende?bienvenida=1')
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
        <h1 className="text-3xl font-black">Crea tu cuenta</h1>
        <p className="mt-2 text-muted-foreground">Guarda tu progreso, tu racha y tu XP.</p>
      </div>
      {errors.form && (
        <p className="rounded-2xl bg-danger-soft p-4 text-center font-bold text-danger-strong" role="alert">
          {errors.form}
        </p>
      )}
      {google && (
        <>
          <GoogleButton label="Registrarme con Google" />
          <OrDivider />
        </>
      )}
      <Field label="Tu nombre" htmlFor="displayName" error={errors.displayName}>
        <Input
          id="displayName"
          name="displayName"
          autoComplete="name"
          required
          maxLength={40}
          aria-invalid={!!errors.displayName}
          onChange={(e) => !touchedUsername && setUsername(suggestUsername(e.target.value))}
        />
      </Field>
      <Field label="Usuario" htmlFor="username" error={errors.username} hint="Letras, números, punto o guion bajo.">
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-bold text-muted-foreground">@</span>
          <Input
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            required
            maxLength={20}
            className="pl-9"
            value={username}
            onChange={(e) => {
              setTouchedUsername(true)
              setUsername(e.target.value.toLowerCase())
            }}
            aria-invalid={!!errors.username}
          />
        </div>
      </Field>
      <Field label="Correo" htmlFor="email" error={errors.email}>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required aria-invalid={!!errors.email} />
      </Field>
      <Field label="Contraseña" htmlFor="password" error={errors.password} hint="Mínimo 8 caracteres.">
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={8} aria-invalid={!!errors.password} />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="mt-2 w-full">
        {pending && <LoaderCircle className="animate-spin" />}
        Crear cuenta
      </Button>
      <p className="text-center text-muted-foreground">
        ¿Ya tienes cuenta?{' '}
        <Link href="/login" className="font-extrabold text-primary hover:underline">
          Inicia sesión
        </Link>
      </p>
    </form>
  )
}
