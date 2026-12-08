import { expect, test } from '@playwright/test'
import { register } from './helpers'

test.beforeEach(async ({ page }) => {
  await register(page)
})

test('resolver un reto del laboratorio SQL', async ({ page }) => {
  await page.goto('/practicar')
  await expect(page.getByTestId('lab-challenge')).toHaveCount(18)
  await page.getByTestId('lab-challenge').first().click()
  await page.waitForURL('**/laboratorio/todos-los-clientes')

  const run = page.getByRole('button', { name: 'Ejecutar' })
  const check = page.getByRole('button', { name: 'Comprobar' })
  const editor = page.getByLabel('Tu consulta SQL')
  await expect(run).toBeEnabled({ timeout: 30_000 }) // Postgres arranca en el navegador

  await editor.fill('SELECT nombre FROM clientes')
  await check.click()
  await expect(page.getByText('Tu resultado tiene 1 columna y se esperaban 2.')).toBeVisible()

  await editor.fill('SELECT * FROM cliente')
  await run.click()
  await expect(page.getByText('La tabla "cliente" no existe.')).toBeVisible()

  // Tocar una tabla en el esquema la escribe en el editor.
  await editor.fill('SELECT nombre, ciudad FROM ')
  await page.getByRole('button', { name: 'Ver tablas' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'clientes', exact: true }).click()
  await expect(editor).toHaveValue('SELECT nombre, ciudad FROM clientes')

  // Otro orden de columnas también vale.
  await editor.fill('select ciudad, nombre from clientes')
  await check.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('¡Reto resuelto!')
  await expect(dialog).toContainText('Ganaste 10 XP')
  await expect(dialog).toContainText('Primera consulta')
  await dialog.getByRole('link', { name: /Siguiente reto/ }).click()
  await page.waitForURL('**/laboratorio/productos-caros')

  await page.goto('/practicar')
  await expect(page.locator('#laboratorio')).toContainText('1/18')
})

test('en la consulta libre los cambios se deshacen', async ({ page }) => {
  await page.goto('/laboratorio/libre')
  const run = page.getByRole('button', { name: 'Ejecutar' })
  const editor = page.getByLabel('Tu consulta SQL')
  await expect(run).toBeEnabled({ timeout: 30_000 })

  await editor.fill('DELETE FROM detalle_venta')
  await run.click()
  await expect(page.getByText('afectó 59 filas')).toBeVisible()

  await editor.fill('SELECT count(*) AS lineas FROM detalle_venta')
  await editor.press('Control+Enter')
  await expect(page.getByRole('table').first().locator('tbody td').first()).toHaveText('59')
})
