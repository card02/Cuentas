import { expect, test } from '@playwright/test'
import type { StepData } from '../src/lib/steps'
import { answerStep, register } from './helpers'

test('descarga un tema, lo practica sin internet y sincroniza al volver', async ({ page, context }) => {
  await register(page)
  const slug = 'etl'
  const topic = (await (await page.request.get(`/api/offline/topics/${slug}`)).json()) as {
    lessons: { id: string; title: string; steps: { data: StepData }[] }[]
  }
  const first = topic.lessons[0]!

  await page.goto(`/aprende/${slug}`)
  // El service worker queda instalado y controlando la página (con la página sin conexión guardada).
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    for (let i = 0; i < 100 && !(await caches.match('/sin-conexion')); i++) await new Promise((r) => setTimeout(r, 100))
  })
  await page.getByTestId('offline-topic').getByRole('button', { name: 'Descargar' }).click()
  await expect(page.getByText('Disponible sin conexión')).toBeVisible()

  await context.setOffline(true)
  await page.goto('/aprende')
  await expect(page.getByRole('heading', { name: 'Practica sin internet' })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Sin conexión' })).toBeVisible()

  await page.getByRole('button', { name: new RegExp(first.title) }).click()
  for (const s of first.steps) {
    await answerStep(page, s.data)
    await page.locator('#primary-action').click()
  }
  await expect(page.getByRole('heading', { name: '¡Lección terminada!' })).toBeVisible()
  await page.getByRole('button', { name: 'Volver a mis lecciones' }).click()
  await expect(page.getByTestId('offline-pending')).toContainText('1 lección pendiente')
  // La siguiente lección se abre sin esperar a la conexión.
  await expect(page.getByRole('button', { name: new RegExp(topic.lessons[1]!.title) })).toBeEnabled()

  await context.setOffline(false)
  await page.getByRole('button', { name: 'Volver a la app' }).click()
  await page.waitForURL('**/aprende')
  const after = (await (await page.request.get(`/api/topics/${slug}`)).json()) as { lessons: { id: string; status: string }[] }
  expect(after.lessons[0]).toMatchObject({ id: first.id, status: 'completed' })
})
