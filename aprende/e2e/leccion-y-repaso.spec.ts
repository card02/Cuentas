import { expect, test } from '@playwright/test'
import type { StepData } from '../src/lib/steps'
import { answerStep, register } from './helpers'

test('una lección con un error y su repaso inteligente', async ({ page }) => {
  await register(page)
  const lessonId = 'sql.fundamentos'
  const lesson = (await (await page.request.get(`/api/lessons/${lessonId}`)).json()) as { steps: { data: StepData }[] }

  await page.goto(`/leccion/${lessonId}`)
  const queue = lesson.steps.map((_, i) => i)
  let failed = false
  for (let i = 0; i < queue.length; i++) {
    const step = lesson.steps[queue[i]!]!.data
    const wrong = !failed && (step.kind === 'choice' || step.kind === 'truefalse')
    await answerStep(page, step, wrong)
    if (wrong) {
      failed = true
      queue.push(queue[i]!) // el reproductor lo vuelve a preguntar al final
      await expect(page.getByText('Respuesta correcta:')).toBeVisible()
    }
    await page.locator('#primary-action').click()
  }
  await expect(page.getByText('¡Lección completada!')).toBeVisible()
  await expect(page.getByText('Primer paso')).toBeVisible() // logro nuevo

  // El ejercicio fallado queda pendiente de repaso.
  await page.goto('/aprende')
  await expect(page.getByTestId('home-review')).toContainText('1 ejercicio para repasar')
  await page.goto('/practicar')
  await expect(page.getByTestId('review-cta')).toContainText('Incluye 1 que fallaste')

  const review = (await (await page.request.get('/api/review')).json()) as { steps: { data: StepData }[] }
  expect(review.steps).toHaveLength(1)
  await page.getByTestId('review-cta').click()
  await page.waitForURL('**/repaso')
  await expect(page.getByText('Consultas SQL · Tablas y SELECT')).toBeVisible()
  for (const s of review.steps) {
    await answerStep(page, s.data)
    await page.locator('#primary-action').click()
  }
  await expect(page.getByText('¡Repaso perfecto!')).toBeVisible()
  await expect(page.getByText('Buena memoria')).toBeVisible()
  // La pantalla de resultados sobrevive al refresco que sigue al guardado.
  await page.waitForLoadState('networkidle')
  await expect(page).toHaveURL(/\/repaso$/)
  await expect(page.getByText('¡Repaso perfecto!')).toBeVisible()

  await page.getByRole('link', { name: 'Seguir practicando' }).click()
  await expect(page.getByText('¡Estás al día con el repaso!')).toBeVisible()
  await page.getByRole('link', { name: 'Práctica extra' }).click()
  await expect(page.getByRole('button', { name: 'Salir del repaso' })).toBeVisible()
})
