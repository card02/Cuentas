/**
 * Prepara la base de datos: aplica migraciones y carga el contenido de las lecciones.
 *
 *   npm run db:setup                → usa DATABASE_URL o, si no existe, PGlite en .data/pglite
 *   tsx scripts/db-setup.ts --only-remote → solo actúa si DATABASE_URL apunta a Postgres (se usa al compilar)
 */
import nextEnv from '@next/env'

// Lee .env, .env.local, etc. igual que Next.js, para que el script y la app usen la misma base.
nextEnv.loadEnvConfig(process.cwd(), !process.argv.includes('--only-remote'))

async function main() {
  const { databaseKind, migrateDatabase, openDatabase } = await import('../src/server/db/client')
  const { seedContent } = await import('../src/server/seed/seed')
  const onlyRemote = process.argv.includes('--only-remote')
  const kind = databaseKind()
  if (onlyRemote && kind !== 'postgres') {
    console.log('ℹ︎  Sin DATABASE_URL de Postgres: se omite la preparación de la base (se hará al iniciar en local).')
    return
  }
  const handle = await openDatabase()
  try {
    console.log(`→ Base de datos: ${kind === 'postgres' ? 'PostgreSQL (DATABASE_URL)' : 'PGlite local (.data/pglite)'}`)
    await migrateDatabase(handle)
    console.log('✓ Migraciones aplicadas')
    const r = await seedContent(handle.db)
    console.log(`✓ Contenido cargado: ${r.areas} áreas, ${r.topics} temas, ${r.lessons} lecciones, ${r.steps} pasos`)
  } finally {
    await handle.close()
  }
}

main().catch((err) => {
  console.error('✗ No se pudo preparar la base de datos:', err)
  process.exit(1)
})
