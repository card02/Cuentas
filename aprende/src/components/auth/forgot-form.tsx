'use client'

import { LoaderCircle, MailCheck } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { type ApiError, api } from '@/lib/api-client'

export function ForgotForm() {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get('email') ?? '')
    setPending(true)
    setErrors({})
    try {
      await api('/api/auth/forgot', { body: { email } })
      setSentTo(email)
    } catch (err) {
      const e = err as ApiError
      setErrors({ ...e.fields, ...(Object.keys(e.fields).length ? {} : { form: e.message }) })
    } finally {
      setPending(false)
    }
  }

  if (sentTo) {
    return (
      <div className="grid justify-items-center gap-4 text-center" role="status">
        <span className="grid size-20 place-items-center rounded-full bg-success-soft text-success-strong">
          <MailCheck className="size-10" />
        </span>
        <h1 className="text-2xl font-black">Revisa tu correo</h1>
        <p className="text-muted-foreground">
          Si <strong className="text-foreground">{sentTo}</strong> tiene una cuenta, te enviamos un enlace para elegir una nueva
          contraseña. Vence en 60 minutos. Revisa también la carpeta de spam.
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Volver a iniciar sesión</Link>
        </Button>
      </div>
    )
  }

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-5" noValidate>
      <div className="text-center">
        <h1 className="text-3xl font-black">¿Olvidaste tu contraseña?</h1>
        <p className="mt-2 text-muted-foreground">Escribe tu correo y te enviaremos un enlace para crear una nueva.</p>
      </div>
      {errors.form && (
        <p className="rounded-2xl bg-danger-soft p-4 text-center font-bold text-danger-strong" role="alert">
          {errors.form}
        </p>
      )}
      <Field label="Correo" htmlFor="email" error={errors.email}>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required aria-invalid={!!errors.email} />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending && <LoaderCircle className="animate-spin" />}
        Enviar enlace
      </Button>
      <p className="text-center text-muted-foreground">
        ¿La recordaste?{' '}
        <Link href="/login" className="font-extrabold text-primary hover:underline">
          Inicia sesión
        </Link>
      </p>
    </form>
  )
}
