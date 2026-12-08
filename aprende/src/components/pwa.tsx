'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { toast } from 'sonner'
import { syncQueue } from '@/lib/offline-sync'
import { plural } from '@/lib/utils'

/**
 * Registra el service worker (en producción) y, cuando hay conexión, envía las lecciones
 * que se hicieron sin internet.
 */
export function Pwa() {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // Una vez por sesión: que la página sin conexión quede con la versión actual de la app.
        if (sessionStorage.getItem('aprende-sw')) return
        sessionStorage.setItem('aprende-sw', '1')
        reg.active?.postMessage({ type: 'refresh-offline' })
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (pathname === '/sin-conexion') return // ahí se sincroniza al pulsar "Volver a la app"
    const sync = () =>
      void syncQueue()
        .then((n) => {
          if (!n) return
          toast.success(`Guardamos ${plural(n, 'lección que hiciste', 'lecciones que hiciste')} sin conexión`)
          router.refresh()
        })
        .catch(() => {})
    sync()
    window.addEventListener('online', sync)
    return () => window.removeEventListener('online', sync)
  }, [pathname, router])

  return null
}
