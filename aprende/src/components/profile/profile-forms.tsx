'use client'

import { LoaderCircle, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { GoogleButton } from '@/components/auth/google-button'
import { PasswordInput } from '@/components/auth/password-input'
import { Button } from '@/components/ui/button'
import { Field, Input, Textarea } from '@/components/ui/input'
import { ApiError, api } from '@/lib/api-client'
import { DAILY_GOALS } from '@/lib/validation'
import { cn } from '@/lib/utils'

type ProfileUser = {
  displayName: string
  username: string
  email: string
  bio: string
  dailyGoalXp: number
  timezone: string
}

export function ProfileForm({ user }: { user: ProfileUser }) {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setPending(true)
    setErrors({})
    try {
      await api('/api/me', {
        method: 'PATCH',
        body: { displayName: f.get('displayName'), username: f.get('username'), email: f.get('email'), bio: f.get('bio') },
      })
      toast.success('Perfil actualizado')
      router.refresh()
    } catch (err) {
      const e = err as ApiError
      setErrors(e.fields)
      toast.error(e.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Field label="Nombre" htmlFor="displayName" error={errors.displayName}>
        <Input id="displayName" name="displayName" defaultValue={user.displayName} maxLength={40} autoComplete="name" required />
      </Field>
      <Field label="Usuario" htmlFor="username" error={errors.username}>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-bold text-muted-foreground">@</span>
          <Input id="username" name="username" defaultValue={user.username} maxLength={20} autoCapitalize="none" className="pl-9" required />
        </div>
      </Field>
      <Field label="Correo" htmlFor="email" error={errors.email}>
        <Input id="email" name="email" type="email" defaultValue={user.email} autoComplete="email" inputMode="email" required />
      </Field>
      <Field label="Sobre mí" htmlFor="bio" error={errors.bio} hint="Opcional · máximo 160 caracteres.">
        <Textarea id="bio" name="bio" defaultValue={user.bio} maxLength={160} rows={3} placeholder="Ej. Analista de datos aprendiendo Power BI" />
      </Field>
      <Button type="submit" disabled={pending} className="w-full sm:w-auto sm:justify-self-start">
        {pending && <LoaderCircle className="animate-spin" />} Guardar cambios
      </Button>
    </form>
  )
}

const GOAL_LABEL: Record<number, string> = { 10: 'Relajada', 20: 'Normal', 30: 'Seria', 50: 'Intensa' }

export function Preferences({ user }: { user: ProfileUser }) {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [goal, setGoal] = useState(user.dailyGoalXp)
  const [deviceTz, setDeviceTz] = useState<string | null>(null)
  useEffect(() => {
    setMounted(true)
    setDeviceTz(Intl.DateTimeFormat().resolvedOptions().timeZone)
  }, [])

  async function save(body: Partial<ProfileUser>, ok: string) {
    try {
      await api('/api/me', { method: 'PATCH', body })
      toast.success(ok)
      router.refresh()
    } catch (err) {
      toast.error((err as ApiError).message)
    }
  }

  return (
    <div className="grid gap-6">
      <fieldset className="grid gap-3">
        <legend className="mb-3 text-sm font-bold">Meta diaria</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DAILY_GOALS.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={goal === g}
              onClick={() => {
                setGoal(g)
                void save({ dailyGoalXp: g }, `Meta diaria: ${g} XP`)
              }}
              className={cn(
                'press rounded-2xl border-2 bg-card p-3 text-center',
                goal === g && 'border-primary bg-accent [--press-shadow:var(--primary-shadow)]',
              )}
            >
              <span className="block text-lg font-black">{g} XP</span>
              <span className="block text-xs font-bold text-muted-foreground">{GOAL_LABEL[g]}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-3 text-sm font-bold">Apariencia</legend>
        <div className="grid grid-cols-3 gap-2">
          {[
            { v: 'light', label: 'Claro', icon: Sun },
            { v: 'dark', label: 'Oscuro', icon: Moon },
            { v: 'system', label: 'Automático', icon: Monitor },
          ].map(({ v, label, icon: Icon }) => (
            <button
              key={v}
              type="button"
              aria-pressed={mounted && theme === v}
              onClick={() => setTheme(v)}
              className={cn(
                'press flex flex-col items-center gap-1 rounded-2xl border-2 bg-card p-3 text-sm font-extrabold',
                mounted && theme === v && 'border-primary bg-accent [--press-shadow:var(--primary-shadow)]',
              )}
            >
              <Icon className="size-5" /> {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-2">
        <p className="text-sm font-bold">Zona horaria (para tu racha diaria)</p>
        <p className="text-muted-foreground">{user.timezone.replace(/_/g, ' ')}</p>
        {deviceTz && deviceTz !== user.timezone && (
          <Button variant="secondary" size="sm" className="justify-self-start" onClick={() => void save({ timezone: deviceTz }, 'Zona horaria actualizada')}>
            Usar la de este dispositivo ({deviceTz.replace(/_/g, ' ')})
          </Button>
        )}
      </div>
    </div>
  )
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    setPending(true)
    setErrors({})
    try {
      await api('/api/me/password', {
        body: { currentPassword: hasPassword ? f.get('currentPassword') : undefined, newPassword: f.get('newPassword') },
      })
      toast.success(hasPassword ? 'Contraseña actualizada. Cerramos tus otras sesiones.' : 'Contraseña creada. Ya puedes entrar con ella.')
      form.reset()
      if (!hasPassword) router.refresh()
    } catch (err) {
      const e = err as ApiError
      setErrors(e.fields)
      toast.error(e.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className="grid gap-4" noValidate>
      {hasPassword ? (
        <Field label="Contraseña actual" htmlFor="currentPassword" error={errors.currentPassword}>
          <PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" required />
        </Field>
      ) : (
        <p className="rounded-2xl bg-muted p-3 text-sm font-semibold text-muted-foreground">
          Entras con Google. Crea una contraseña si también quieres entrar con tu correo o usuario.
        </p>
      )}
      <Field label="Nueva contraseña" htmlFor="newPassword" error={errors.newPassword} hint="Mínimo 8 caracteres.">
        <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" minLength={8} required />
      </Field>
      <Button type="submit" variant="outline" disabled={pending} className="w-full sm:w-auto sm:justify-self-start">
        {pending && <LoaderCircle className="animate-spin" />} {hasPassword ? 'Cambiar contraseña' : 'Crear contraseña'}
      </Button>
    </form>
  )
}

export function GoogleConnection({ connected, canDisconnect }: { connected: boolean; canDisconnect: boolean }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function disconnect() {
    setPending(true)
    try {
      await api('/api/me/google', { method: 'DELETE' })
      toast.success('Desconectamos tu cuenta de Google.')
      router.refresh()
    } catch (err) {
      toast.error((err as ApiError).message)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-3" data-testid="google-connection">
      <div className="min-w-0">
        <p className="font-extrabold">Google</p>
        <p className="text-sm font-semibold text-muted-foreground">
          {connected ? 'Conectada: puedes entrar con un toque.' : 'Entra con tu cuenta de Google sin escribir contraseña.'}
        </p>
      </div>
      {connected ? (
        <Button
          variant="outline"
          size="sm"
          disabled={pending || !canDisconnect}
          title={canDisconnect ? undefined : 'Crea una contraseña antes de desconectar Google'}
          onClick={() => void disconnect()}
        >
          {pending && <LoaderCircle className="animate-spin" />} Desconectar
        </Button>
      ) : (
        <GoogleButton label="Conectar" link className="h-10 w-auto px-4 text-sm" />
      )}
    </div>
  )
}

export function LogoutButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  return (
    <Button
      variant="outline"
      className="w-full text-danger"
      disabled={pending}
      onClick={async () => {
        setPending(true)
        try {
          await api('/api/auth/logout', { method: 'POST' })
        } finally {
          router.replace('/login')
          router.refresh()
        }
      }}
    >
      <LogOut /> Cerrar sesión
    </Button>
  )
}
