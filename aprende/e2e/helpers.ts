import { type Page, expect } from '@playwright/test'
import type { StepData } from '../src/lib/steps'

const plain = (t: string) => t.replace(/\*\*|`/g, '')
const exact = (t: string) => new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)

/** Crea una cuenta nueva (cada prueba usa la suya) y deja la sesión iniciada. */
export async function register(page: Page) {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  const user = { name: `Prueba ${id}`, email: `e2e-${id}@example.com`, password: 'aprende123' }
  await page.goto('/registro')
  await page.getByLabel('Tu nombre').fill(user.name)
  await page.getByLabel('Correo', { exact: true }).fill(user.email)
  await page.getByLabel('Contraseña', { exact: true }).fill(user.password)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await page.waitForURL('**/aprende**')
  return user
}

/** Responde un ejercicio del reproductor (bien o, si se pide, mal) y pulsa Comprobar. */
export async function answerStep(page: Page, step: StepData, wrong = false) {
  switch (step.kind) {
    case 'concept':
      await expect(page.getByRole('heading', { name: step.title })).toBeVisible()
      return
    case 'choice': {
      const idx = wrong ? (step.answer + 1) % step.options.length : step.answer
      await page.getByRole('radio', { name: plain(step.options[idx]!) }).click()
      break
    }
    case 'truefalse': {
      const value = wrong ? !step.answer : step.answer
      await page.getByRole('button', { name: value ? 'Verdadero' : 'Falso', exact: true }).click()
      break
    }
    case 'fill':
      for (const a of step.answers) await page.getByTestId('bank-tile').filter({ hasText: exact(a) }).locator('visible=true').first().click()
      break
    case 'order':
      for (const it of step.items) await page.getByTestId('bank-tile').filter({ hasText: exact(plain(it)) }).first().click()
      break
    case 'match':
      for (const [l, r] of step.pairs) {
        await page.getByTestId('match-left').filter({ hasText: exact(l) }).click()
        await page.getByTestId('match-right').filter({ hasText: exact(r) }).click()
      }
      break
  }
  if (step.kind !== 'match') await page.locator('#primary-action').click()
  await expect(page.getByRole('status')).toBeVisible()
}

/** Diferencia entre el ancho del documento y el de la ventana (0 = sin desborde horizontal). */
export function horizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
}
