/**
 * Da o quita el rol de administrador (editor de contenido).
 *
 *   npm run admin -- tu-usuario            → lo vuelve admin
 *   npm run admin -- correo@ejemplo.com    → también por correo
 *   npm run admin -- tu-usuario --quitar   → lo regresa a usuario normal
 *
 * Usa la misma base que la app (DATABASE_URL o PGlite en .data/pglite).
 * Con PGlite, detén `npm run dev` antes: la base local solo admite un proceso a la vez.
 */
import nextEnv from '@next/env'

nextEnv.loadEnvConfig(process.cwd(), true)

async function main() {
  const args = process.argv.slice(2)
  const identifier = args.find((a) => !a.startsWith('--'))
  if (!identifier) {
    console.error('Uso: npm run admin -- <usuario o correo> [--quitar]')
    process.exit(1)
  }
  const role = args.includes('--quitar') ? 'user' : 'admin'
  const { setRole } = await import('../src/server/services/users')
  const { closeDb } = await import('../src/server/db/client')
  try {
    const row = await setRole(identifier, role)
    if (!row) {
      console.error(`✗ No existe ningún usuario «${identifier}».`)
      process.exitCode = 1
      return
    }
    console.log(`✓ @${row.username} (${row.email}) ahora tiene el rol «${row.role}».`)
  } finally {
    await closeDb()
  }
}

main().catch((err) => {
  console.error('✗ No se pudo cambiar el rol:', err)
  process.exit(1)
})
