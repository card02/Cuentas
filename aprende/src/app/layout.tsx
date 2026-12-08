import '@fontsource-variable/nunito'
import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Providers } from '@/components/providers'
import { Pwa } from '@/components/pwa'

export const metadata: Metadata = {
  title: { default: 'Aprende', template: '%s · Aprende' },
  description: 'Lecciones cortas y ejercicios de Power BI, SQL, ETL, modelado dimensional, tableros, Claude, Claude Code y MCP.',
  applicationName: 'Aprende',
  appleWebApp: { capable: true, title: 'Aprende', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf9fd' },
    { media: '(prefers-color-scheme: dark)', color: '#17151f' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body>
        <Providers>
          {children}
          <Pwa />
        </Providers>
      </body>
    </html>
  )
}
