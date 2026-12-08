'use client'

import { BellRing, LoaderCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { type ApiError, api } from '@/lib/api-client'

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6) // 6:00 a 23:00

function keyToBytes(base64: string) {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

async function registration() {
  await navigator.serviceWorker.register('/sw.js')
  return navigator.serviceWorker.ready
}

type Support = 'checking' | 'ok' | 'unsupported' | 'denied'

/** Recordatorio diario por notificación push: hora (por usuario) y suscripción (por dispositivo). */
export function Reminders({ hour: initialHour, configured, publicKey, timezone }: { hour: number | null; configured: boolean; publicKey: string | null; timezone: string }) {
  const router = useRouter()
  const [hour, setHour] = useState(initialHour)
  const [support, setSupport] = useState<Support>('checking')
  const [here, setHere] = useState(false)
  const [busy, setBusy] = useState<null | 'save' | 'test'>(null)

  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      setSupport('unsupported')
      return
    }
    setSupport(Notification.permission === 'denied' ? 'denied' : 'ok')
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setHere(!!sub))
      .catch(() => {})
  }, [])

  async function subscribeHere() {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      setSupport(permission === 'denied' ? 'denied' : 'ok')
      throw new Error('Necesitamos tu permiso para mandarte notificaciones.')
    }
    const reg = await registration()
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(publicKey!) }))
    await api('/api/me/push', { body: sub.toJSON() })
    setHere(true)
  }

  async function choose(value: number | null) {
    setBusy('save')
    try {
      if (value !== null && !here) await subscribeHere()
      if (value === null && here) {
        const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()
        if (sub) {
          await api('/api/me/push', { method: 'DELETE', body: { endpoint: sub.endpoint } }).catch(() => {})
          await sub.unsubscribe().catch(() => {})
        }
        setHere(false)
      }
      await api('/api/me/reminder', { method: 'PUT', body: { hour: value } })
      setHour(value)
      toast.success(value === null ? 'Recordatorio apagado' : `Te recordaremos a las ${value}:00`)
      router.refresh()
    } catch (err) {
      toast.error((err as ApiError).message ?? 'No se pudo activar el recordatorio')
    } finally {
      setBusy(null)
    }
  }

  async function activateHere() {
    setBusy('save')
    try {
      await subscribeHere()
      toast.success('Listo: este dispositivo también recibirá el recordatorio')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  async function test() {
    setBusy('test')
    try {
      await api('/api/me/push/test', { method: 'POST' })
      toast.success('Notificación enviada: debería llegarte en unos segundos')
    } catch (err) {
      toast.error((err as ApiError).message)
    } finally {
      setBusy(null)
    }
  }

  if (!configured) {
    return <p className="text-sm font-semibold text-muted-foreground">Los recordatorios todavía no están disponibles en este servidor.</p>
  }

  return (
    <div className="grid gap-4" data-testid="reminders">
      <div className="flex flex-wrap items-center gap-3">
        <BellRing className="size-6 shrink-0 text-streak" />
        <label htmlFor="reminder-hour" className="font-bold">
          Recordarme practicar
        </label>
        <select
          id="reminder-hour"
          value={hour ?? ''}
          disabled={busy !== null || support === 'unsupported' || support === 'checking'}
          onChange={(e) => void choose(e.target.value === '' ? null : Number(e.target.value))}
          className="h-11 rounded-xl border-2 border-input bg-card px-3 font-bold"
        >
          <option value="">Apagado</option>
          {HOURS.map((h) => (
            <option key={h} value={h}>
              a las {h}:00
            </option>
          ))}
        </select>
        {busy === 'save' && <LoaderCircle className="size-5 animate-spin" />}
      </div>

      {support === 'unsupported' && (
        <p className="rounded-2xl bg-muted p-3 text-sm font-semibold text-muted-foreground">
          Este navegador no admite notificaciones. En iPhone, agrega Aprende a tu pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde
          ahí.
        </p>
      )}
      {support === 'denied' && (
        <p className="rounded-2xl bg-danger-soft p-3 text-sm font-bold text-danger-strong">
          Bloqueaste las notificaciones de este sitio. Actívalas en los ajustes del navegador y vuelve a intentarlo.
        </p>
      )}
      {hour !== null && (
        <p className="text-sm text-muted-foreground">
          Te avisamos a esa hora ({timezone.replace(/_/g, ' ')}) solo si ese día todavía no has practicado.
        </p>
      )}
      {hour !== null && support === 'ok' && (
        <div className="flex flex-wrap gap-2">
          {!here && (
            <Button variant="outline" size="sm" disabled={busy !== null} onClick={() => void activateHere()}>
              Activar también en este dispositivo
            </Button>
          )}
          {here && (
            <Button variant="outline" size="sm" disabled={busy !== null} onClick={() => void test()}>
              {busy === 'test' && <LoaderCircle className="animate-spin" />} Enviar una prueba
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
