import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // La app vive en una subcarpeta del repositorio: esta es su raíz.
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
  // En el servidor, PGlite (Postgres embebido para desarrollo) y pg se cargan desde node_modules.
  // En el navegador, el laboratorio SQL sí empaqueta PGlite dentro de un Web Worker.
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  // Permite abrir `npm run dev` desde el celular en la misma red wifi (http://192.168.x.x:3000).
  // Si tu red usa otra IP o nombre, agrégalo en ALLOWED_DEV_ORIGINS (separado por comas).
  allowedDevOrigins: [
    '192.168.*.*',
    '10.*.*.*',
    '172.*.*.*',
    '*.local',
    ...(process.env.ALLOWED_DEV_ORIGINS?.split(',').map((s) => s.trim()).filter(Boolean) ?? []),
  ],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      {
        // El service worker siempre se revisa en la red para que las actualizaciones lleguen rápido.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        ],
      },
    ]
  },
}

export default nextConfig
