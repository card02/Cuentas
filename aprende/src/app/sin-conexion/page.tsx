import type { Metadata } from 'next'
import { OfflineApp } from '@/components/offline/offline-app'

export const metadata: Metadata = { title: 'Sin conexión' }
// Página estática: el service worker la guarda y la muestra cuando no hay internet.
export const dynamic = 'force-static'

export default function OfflinePage() {
  return <OfflineApp />
}
