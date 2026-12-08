import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { sql } from 'drizzle-orm'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from './schema'

/**
 * Conexión a la base de datos.
 *
 * - Con DATABASE_URL=postgres://... se usa PostgreSQL real (producción: Neon, Supabase, etc.).
 * - Sin DATABASE_URL se usa PGlite, un Postgres completo embebido que guarda los datos
 *   en .data/pglite: así la app corre en tu computadora sin instalar nada.
 * - DATABASE_URL=memory:// crea una base en memoria (pruebas).
 *
 * Ambos motores hablan el mismo SQL de Postgres, así que el código es el mismo.
 */
export type Db = NodePgDatabase<typeof schema>

type Handle = { db: Db; close: () => Promise<void>; kind: 'postgres' | 'pglite' }

// Las rutas se resuelven desde la raíz del proyecto (donde se ejecutan npm run dev / build / start).
const MIGRATIONS = path.resolve(process.cwd(), 'drizzle')

export function databaseKind(url = process.env.DATABASE_URL): Handle['kind'] {
  return url && /^postgres(ql)?:\/\//.test(url) ? 'postgres' : 'pglite'
}

export async function openDatabase(url = process.env.DATABASE_URL): Promise<Handle> {
  if (databaseKind(url) === 'postgres') {
    const { Pool } = await import('pg')
    const { drizzle } = await import('drizzle-orm/node-postgres')
    const pool = new Pool({ connectionString: url, max: 5 })
    return { db: drizzle(pool, { schema }), close: () => pool.end(), kind: 'postgres' }
  }
  const { PGlite } = await import('@electric-sql/pglite')
  const { drizzle } = await import('drizzle-orm/pglite')
  const dataDir = url === 'memory://' ? undefined : url?.replace(/^pglite:\/\//, '') || path.resolve('.data/pglite')
  if (dataDir) mkdirSync(dataDir, { recursive: true })
  const client = new PGlite(dataDir)
  const db = drizzle(client, { schema }) as unknown as Db
  return { db, close: () => client.close(), kind: 'pglite' }
}

/** Aplica las migraciones SQL de la carpeta drizzle/. Es idempotente. */
export async function migrateDatabase(handle: Handle) {
  if (handle.kind === 'postgres') {
    const { migrate } = await import('drizzle-orm/node-postgres/migrator')
    await migrate(handle.db, { migrationsFolder: MIGRATIONS })
  } else {
    const { migrate } = await import('drizzle-orm/pglite/migrator')
    await migrate(handle.db as unknown as Parameters<typeof migrate>[0], { migrationsFolder: MIGRATIONS })
  }
}

// Una sola conexión por proceso (también sobrevive a la recarga en caliente de `next dev`).
const globalForDb = globalThis as unknown as { __aprendeDb?: Promise<Handle> }

export function getDb(): Promise<Db> {
  if (!globalForDb.__aprendeDb) {
    globalForDb.__aprendeDb = (async () => {
      const handle = await openDatabase()
      // En local (PGlite) las migraciones y el contenido se cargan solos; en producción se hace al compilar.
      if (handle.kind === 'pglite') {
        await migrateDatabase(handle)
        const [row] = await handle.db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(schema.topics)
        if (!row?.n) {
          const { seedContent } = await import('../seed/seed')
          await seedContent(handle.db)
        }
      }
      return handle
    })().catch((err) => {
      globalForDb.__aprendeDb = undefined
      throw err
    })
  }
  return globalForDb.__aprendeDb.then((h) => h.db)
}

/** Solo para pruebas: usa una base concreta como la conexión global. */
export function setDbForTests(handle: Handle) {
  globalForDb.__aprendeDb = Promise.resolve(handle)
}

/** Cierra la conexión global (scripts de línea de comandos). */
export async function closeDb() {
  const pending = globalForDb.__aprendeDb
  globalForDb.__aprendeDb = undefined
  if (pending) await (await pending).close()
}
