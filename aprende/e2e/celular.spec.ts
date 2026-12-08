import { expect, test } from '@playwright/test'
import { horizontalOverflow, register } from './helpers'

test.describe('pantalla de 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('ninguna página se desborda a lo ancho', async ({ page }) => {
    await register(page)
    for (const path of ['/aprende', '/aprende/sql', '/aprende/modelado', '/practicar', '/glosario', '/perfil', '/repaso', '/sin-conexion']) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      expect(await horizontalOverflow(page), path).toBeLessThanOrEqual(0)
    }
    // Un resultado ancho se desplaza dentro de su tabla, no la página.
    await page.goto('/laboratorio/ventas-con-cliente')
    await expect(page.getByRole('button', { name: 'Ejecutar' })).toBeEnabled({ timeout: 30_000 })
    await page.getByLabel('Tu consulta SQL').fill('SELECT v.*, c.* FROM ventas v JOIN clientes c ON c.id = v.cliente_id')
    await page.getByRole('button', { name: 'Ejecutar' }).click()
    await expect(page.getByRole('table').first()).toBeVisible()
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0)
  })

  test('las pantallas sin sesión tampoco se desbordan', async ({ page }) => {
    for (const path of ['/login', '/registro', '/olvide', '/restablecer?token=x'.padEnd(40, 'x')]) {
      await page.goto(path)
      expect(await horizontalOverflow(page), path).toBeLessThanOrEqual(0)
    }
  })
})

test('menú inferior, perfil, logros y volver a entrar', async ({ page }) => {
  const user = await register(page)
  const nav = page.getByRole('navigation', { name: 'Principal' })
  await expect(nav.getByRole('link')).toHaveText(['Aprender', 'Practicar', 'Glosario', 'Perfil'])

  await nav.getByRole('link', { name: 'Perfil' }).click()
  await expect(page.getByRole('heading', { name: user.name })).toBeVisible()
  await expect(page.getByText(user.email)).toBeVisible()
  await expect(page.locator('#logros')).toContainText('0/17')

  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await page.waitForURL(/\/(login)?$/)
  await page.goto('/login')
  await page.getByLabel('Correo o usuario').fill(user.email)
  await page.getByLabel('Contraseña', { exact: true }).fill(user.password)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await page.waitForURL('**/aprende**')
})
