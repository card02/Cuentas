import { defineConfig } from 'drizzle-kit'

// Solo se usa para generar migraciones SQL a partir del esquema (npm run db:generate).
// Las migraciones se aplican con scripts/db-setup.ts (PGlite en local, Postgres en producción).
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  ...(process.env.DATABASE_URL ? { dbCredentials: { url: process.env.DATABASE_URL } } : {}),
})
