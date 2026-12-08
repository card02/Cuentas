import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Aprende — Datos e IA',
    short_name: 'Aprende',
    description: 'Lecciones cortas y ejercicios de Power BI, SQL, ETL, modelado dimensional, tableros, Claude, Claude Code y MCP.',
    lang: 'es',
    start_url: '/aprende',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#faf9fd',
    theme_color: '#6d4ee8',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
