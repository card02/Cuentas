import { defineConfig, devices } from '@playwright/test'

/**
 * Pruebas de punta a punta en un celular emulado (Pixel 7).
 * `npm run e2e` levanta la app ya compilada (`npm run build` antes) con la base PGlite local.
 * Si ya hay un servidor en el puerto, fuera de CI lo reutiliza.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100)

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'es-GT',
    timezoneId: 'America/Guatemala',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'celular', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `npm run db:setup && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
