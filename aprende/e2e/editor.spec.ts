import { expect, test } from '@playwright/test'
import { E2E_ADMIN } from './accounts'
import { register } from './helpers'

test('el editor solo existe para administradores', async ({ page }) => {
  await register(page)
  await page.goto('/perfil')
  await expect(page.getByTestId('admin-link')).toHaveCount(0)
  const res = await page.goto('/admin')
  expect(res?.status()).toBe(404)
})

test('un administrador crea un tema y una lección, la publica y la prueba', async ({ page }) => {
  const id = Date.now().toString(36)
  await page.goto('/login')
  await page.getByLabel('Correo o usuario').fill(E2E_ADMIN.username)
  await page.getByLabel('Contraseña', { exact: true }).fill(E2E_ADMIN.password)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await page.waitForURL('**/aprende')

  await page.goto('/perfil')
  await page.getByTestId('admin-link').click()
  await expect(page.getByRole('heading', { name: 'Temas', exact: true })).toBeVisible()

  // Tema nuevo
  await page.getByLabel('Título', { exact: true }).fill(`Excel ${id}`)
  await page.getByLabel('Identificador (para la dirección)').fill(`excel-${id}`)
  await page.getByLabel('Frase corta').fill('Fórmulas y tablas')
  await page.getByLabel('Descripción').fill('Lo básico de las hojas de cálculo.')
  await page.getByRole('button', { name: 'Icono file-spreadsheet' }).click()
  await page.getByRole('button', { name: 'Crear tema' }).click()
  await page.waitForURL(`**/admin/temas/excel-${id}`)

  // Lección nueva (nace como borrador)
  await page.getByLabel('Título', { exact: true }).first().fill('Primeras fórmulas')
  await expect(page.getByLabel('Identificador')).toHaveValue('primeras-formulas')
  await page.getByLabel('Resumen').fill('SUMA y PROMEDIO')
  await page.getByRole('button', { name: 'Crear lección' }).click()
  await page.waitForURL('**/admin/lecciones/**')
  await expect(page.getByTestId('lesson-status')).toHaveText('Borrador')

  // Pasos: un concepto y una pregunta de opción múltiple
  await page.getByRole('button', { name: 'Agregar' }).click()
  await page.getByLabel('Título', { exact: true }).first().fill('La función SUMA')
  await page.getByLabel('Texto', { exact: true }).fill('**SUMA** agrega los valores de un rango.')
  await page.getByLabel('Nuevo paso:').selectOption('choice')
  await page.getByRole('button', { name: 'Agregar' }).click()
  await page.getByLabel('Pregunta').fill('¿Qué fórmula suma A1 a A3?')
  await page.getByLabel('Opciones (marca la correcta): 1').fill('=SUMA(A1:A3)')
  await page.getByLabel('Opciones (marca la correcta): 2').fill('=PROMEDIO(A1:A3)')
  await page.getByLabel('Explicación (se muestra al responder)').fill('SUMA agrega; PROMEDIO divide entre la cantidad.')
  await page.getByRole('button', { name: 'Guardar pasos' }).click()
  await expect(page.getByText('Todo guardado')).toBeVisible()

  await page.getByRole('button', { name: 'Publicar' }).click()
  await expect(page.getByTestId('lesson-status')).toHaveText('Publicada')

  // Vista previa
  await page.getByRole('link', { name: 'Vista previa' }).click()
  await expect(page.getByRole('heading', { name: 'La función SUMA' })).toBeVisible()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('radio', { name: '=SUMA(A1:A3)' }).click()
  await page.getByRole('button', { name: 'Comprobar' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByRole('heading', { name: 'Fin de la vista previa' })).toBeVisible()
  await expect(page.getByText('1 de 1 ejercicios correctos')).toBeVisible()

  // Ya aparece en la app para los alumnos
  await page.goto(`/aprende/excel-${id}`)
  await expect(page.getByText('Primeras fórmulas')).toBeVisible()
})
