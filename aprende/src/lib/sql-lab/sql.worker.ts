/// <reference lib="webworker" />
/**
 * Web Worker del laboratorio SQL: corre un Postgres completo (PGlite) en el navegador
 * con la base de la tienda. Cada consulta se ejecuta dentro de una transacción que se
 * deshace al terminar, así los datos siempre vuelven a su estado original.
 */
import { PGlite } from '@electric-sql/pglite'
import { TIENDA_SQL } from '@content/lab/tienda'
import { LAB_PARSERS } from './parsers'
import { MAX_ROWS, type QueryError, type WorkerRequest, type WorkerResponse } from './protocol'

declare const self: DedicatedWorkerGlobalScope

let db: PGlite | null = null
// Las consultas se ejecutan una por una para que sus transacciones no se mezclen.
let queue: Promise<void> = Promise.resolve()

function post(msg: WorkerResponse) {
  self.postMessage(msg)
}

async function init() {
  const t0 = performance.now()
  // El empaquetador publica pglite.wasm, initdb.wasm y pglite.data como archivos estáticos con hash.
  db = await PGlite.create({ parsers: LAB_PARSERS })
  await db.exec(TIENDA_SQL)
  post({ type: 'ready', ms: Math.round(performance.now() - t0) })
}

function toError(err: unknown): QueryError {
  const e = err as { message?: string; hint?: string; position?: string | number }
  const position = e.position !== undefined ? Number(e.position) : undefined
  return {
    message: e.message ?? String(err),
    ...(e.hint ? { hint: e.hint } : {}),
    ...(position !== undefined && Number.isFinite(position) ? { position } : {}),
  }
}

async function run(id: number, sqlText: string) {
  if (!db) return post({ type: 'result', id, ok: false, error: { message: 'La base aún no está lista' } })
  const t0 = performance.now()
  await db.exec('BEGIN')
  try {
    const r = await db.query<unknown[]>(sqlText, [], { rowMode: 'array' })
    const rows = (r.rows as unknown[][]).slice(0, MAX_ROWS).map((row) => row.map((v) => (v === null ? null : String(v))))
    post({
      type: 'result',
      id,
      ok: true,
      result: {
        columns: r.fields.map((f) => ({ name: f.name, typeId: f.dataTypeID })),
        rows,
        rowCount: r.rows.length,
        affected: r.fields.length === 0 ? (r.affectedRows ?? 0) : null,
        ms: Math.round(performance.now() - t0),
      },
    })
  } catch (err) {
    post({ type: 'result', id, ok: false, error: toError(err) })
  } finally {
    try {
      await db.exec('ROLLBACK')
    } catch {
      // Sin transacción abierta (por ejemplo si la consulta fue COMMIT): no pasa nada.
    }
  }
}

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data
  if (msg.type === 'init') {
    init().catch((err) => post({ type: 'init-error', message: (err as Error).message ?? String(err) }))
  } else if (msg.type === 'run') {
    queue = queue.then(() => run(msg.id, msg.sql))
  }
}
