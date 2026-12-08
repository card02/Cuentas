import { expect, test } from '@playwright/test'
import { register } from './helpers'
import { waitForEmail } from './outbox'

test('recupera la contraseña con el enlace del correo', async ({ page }) => {
  const user = await register(page)
  await page.goto('/perfil')
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await page.waitForURL('**/login')

  await page.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).click()
  await page.waitForURL('**/olvide')
  await page.getByLabel('Correo', { exact: true }).fill(user.email)
  await page.getByRole('button', { name: 'Enviar enlace' }).click()
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible()

  const mail = await waitForEmail(user.email)
  expect(mail.subject).toContain('Restablece')
  const url = mail.text.match(/https?:\/\/\S+\/restablecer\?token=[\w-]+/)?.[0]
  expect(url).toBeTruthy()

  await page.goto(url!)
  await page.getByLabel('Nueva contraseña').fill('nuevaClave456')
  await page.getByLabel('Repite la contraseña').fill('nuevaClave456')
  await page.getByRole('button', { name: 'Guardar y entrar' }).click()
  await page.waitForURL('**/aprende')

  // El enlace ya no sirve una segunda vez.
  const token = new URL(url!).searchParams.get('token')
  const again = await page.request.post('/api/auth/reset', {
    data: { token, password: 'terceraClave789' },
    headers: { Origin: new URL(page.url()).origin },
  })
  expect(again.status()).toBe(400)

  // Y la contraseña nueva sirve para entrar.
  await page.goto('/perfil')
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await page.waitForURL('**/login')
  await page.getByLabel('Correo o usuario').fill(user.email)
  await page.getByLabel('Contraseña', { exact: true }).fill('nuevaClave456')
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await page.waitForURL('**/aprende')
})
