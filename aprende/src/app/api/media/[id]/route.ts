import { getMedia } from '@/server/services/admin'

/**
 * GET /api/media/:id — imagen subida desde el editor (pública, como las ilustraciones).
 * El contenido de un id nunca cambia, así que se guarda en caché para siempre.
 * Un SVG abierto directamente queda aislado (sandbox): no puede ejecutar código.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const file = await getMedia(id)
  if (!file) return new Response('No encontrado', { status: 404 })
  return new Response(file.bytes as BodyInit, {
    headers: {
      'Content-Type': file.mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
