/** Mensajes entre la página y el Web Worker que ejecuta PGlite. */

export type QueryColumn = { name: string; typeId: number }

export type QueryResult = {
  columns: QueryColumn[]
  /** Valores tal como los devuelve Postgres en texto (NULL = null). */
  rows: (string | null)[][]
  /** Filas totales (rows puede venir recortado). */
  rowCount: number
  /** Filas afectadas por INSERT/UPDATE/DELETE. */
  affected: number | null
  ms: number
}

export type QueryError = { message: string; hint?: string; position?: number }

export type WorkerRequest = { type: 'init' } | { type: 'run'; id: number; sql: string }

export type WorkerResponse =
  | { type: 'ready'; ms: number }
  | { type: 'init-error'; message: string }
  | { type: 'result'; id: number; ok: true; result: QueryResult }
  | { type: 'result'; id: number; ok: false; error: QueryError }

/** Máximo de filas que se envían a la página (la comparación usa este mismo límite). */
export const MAX_ROWS = 2000
