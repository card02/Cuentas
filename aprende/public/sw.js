/*
 * Service worker de Aprende.
 * - Notificaciones push: recordatorios de racha.
 * - Sin conexión: guarda los archivos de la app y, si no hay internet, muestra /sin-conexion,
 *   donde se practican las lecciones descargadas.
 * Las respuestas de la API y las páginas con datos del usuario no se guardan.
 */
const VERSION = 'v1'
const STATIC_CACHE = `aprende-static-${VERSION}`
const MEDIA_CACHE = `aprende-media-${VERSION}`
const PAGES_CACHE = `aprende-pages-${VERSION}`
const OFFLINE_URL = '/sin-conexion'
const MAX_STATIC = 400

/** Guarda la página sin conexión y los archivos que necesita (JS, CSS, fuentes). */
async function cacheOfflinePage() {
  const res = await fetch(OFFLINE_URL, { cache: 'no-store', credentials: 'same-origin' })
  if (!res.ok) return
  const html = await res.clone().text()
  const pages = await caches.open(PAGES_CACHE)
  await pages.put(OFFLINE_URL, res)
  const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])]
  const statics = await caches.open(STATIC_CACHE)
  await Promise.all(
    [...assets, '/icon.svg', '/manifest.webmanifest'].map(async (url) => {
      if (await statics.match(url)) return
      try {
        const r = await fetch(url)
        if (r.ok) await statics.put(url, r)
      } catch {}
    }),
  )
  const keys = await statics.keys()
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_STATIC))) await statics.delete(k)
}

self.addEventListener('install', (event) => {
  event.waitUntil(cacheOfflinePage().catch(() => {}).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  const keep = [STATIC_CACHE, MEDIA_CACHE, PAGES_CACHE]
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith('aprende-') && !keep.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  // La app lo pide al abrirse: así la página sin conexión usa la versión más reciente.
  if (event.data && event.data.type === 'refresh-offline') event.waitUntil(cacheOfflinePage().catch(() => {}))
})

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE)
  const hit = await cache.match(request)
  if (hit) return hit
  const res = await fetch(request)
  if (res.ok) cache.put(request, res.clone())
  return res
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(MEDIA_CACHE)
  const hit = await cache.match(request)
  const network = fetch(request)
    .then((res) => {
      if (res.ok) cache.put(request, res.clone())
      return res
    })
    .catch(() => hit)
  return hit || network
}

async function networkFirstNavigation(request) {
  try {
    return await fetch(request)
  } catch {
    const pages = await caches.open(PAGES_CACHE)
    return (await pages.match(OFFLINE_URL)) || new Response('Sin conexión', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request))
    return
  }
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(request))
    return
  }
  if (url.pathname.startsWith('/ilustraciones/') || url.pathname.startsWith('/api/media/') || url.pathname === '/icon.svg') {
    event.respondWith(staleWhileRevalidate(request))
  }
  // Todo lo demás (API, RSC, imágenes de perfil) va directo a la red.
})

// ─── Notificaciones ──────────────────────────────────────────────────────────

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  const title = data.title || 'Aprende'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '¡Es hora de practicar!',
      icon: '/icon.svg',
      badge: '/icon.svg',
      tag: data.tag || 'aprende',
      renotify: false,
      data: { url: typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/aprende' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/aprende', self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (w.url.startsWith(self.location.origin) && 'focus' in w) {
          w.navigate(target).catch(() => {})
          return w.focus()
        }
      }
      return self.clients.openWindow(target)
    }),
  )
})
