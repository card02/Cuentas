/**
 * Crea (si no existe) la cuenta de administrador que usan las pruebas e2e.
 * Corre antes de iniciar el servidor de pruebas: la base PGlite solo admite un proceso.
 */
import nextEnv from '@next/env'
import { E2E_ADMIN } from './accounts'

nextEnv.loadEnvConfig(process.cwd(), false)

async function main() {
  const { registerUser, setRole, findUserIdByEmail } = await import('../src/server/services/users')
  const { closeDb } = await import('../src/server/db/client')
  try {
    if (!(await findUserIdByEmail(E2E_ADMIN.email))) {
      await registerUser({ displayName: 'Admin de pruebas', username: E2E_ADMIN.username, email: E2E_ADMIN.email, password: E2E_ADMIN.password })
    }
    await setRole(E2E_ADMIN.username, 'admin')
    console.log(`✓ Administrador de pruebas listo (@${E2E_ADMIN.username})`)
  } finally {
    await closeDb()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
