import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { compareResults, type Table } from '@/lib/sql-lab/compare'
import { LAB_PARSERS } from '@/lib/sql-lab/parsers'
import { LAB_CHALLENGES, LAB_LEVELS } from './challenges'
import { TIENDA_SQL, TIENDA_TABLES } from './tienda'

let db: PGlite

async function run(sql: string): Promise<Table> {
  await db.exec('BEGIN')
  try {
    const r = await db.query<unknown[]>(sql, [], { rowMode: 'array' })
    return {
      columns: r.fields.map((f) => ({ name: f.name })),
      rows: (r.rows as unknown[][]).map((row) => row.map((v) => (v === null ? null : String(v)))),
    }
  } finally {
    await db.exec('ROLLBACK')
  }
}

beforeAll(async () => {
  db = await PGlite.create({ parsers: LAB_PARSERS })
  await db.exec(TIENDA_SQL)
}, 60_000)

afterAll(async () => {
  await db?.close()
})

describe('base de la tienda', () => {
  it('carga las tablas descritas en el esquema', async () => {
    for (const t of TIENDA_TABLES) {
      const r = await run(`SELECT * FROM ${t.name} LIMIT 1`)
      expect(r.columns.map((c) => c.name)).toEqual(t.columns.map((c) => c.name))
    }
  })

  it('el total de cada venta cuadra con su detalle', async () => {
    const r = await run(`
      SELECT v.id FROM ventas v
      JOIN detalle_venta d ON d.venta_id = v.id
      GROUP BY v.id, v.total
      HAVING v.total <> SUM(d.cantidad * d.precio_unitario)`)
    expect(r.rows).toEqual([])
  })

  it('las consultas que modifican datos se deshacen', async () => {
    await expect(run('DELETE FROM detalle_venta')).resolves.toBeTruthy()
    const r = await run('SELECT COUNT(*) FROM detalle_venta')
    expect(Number(r.rows[0]?.[0])).toBeGreaterThan(0)
  })
})

describe('retos del laboratorio', () => {
  it('tienen ids únicos y niveles válidos', () => {
    const ids = LAB_CHALLENGES.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    const levels = new Set(LAB_LEVELS.map((l) => l.level))
    for (const c of LAB_CHALLENGES) {
      expect(c.id).toMatch(/^[a-z0-9-]+$/)
      expect(levels.has(c.level)).toBe(true)
      expect(c.xp).toBeGreaterThan(0)
      expect(c.starter.trim().length).toBeGreaterThan(0)
      expect(c.ordered ? c.orderKey?.length : 1).toBeTruthy()
    }
  })

  for (const c of LAB_CHALLENGES) {
    it(`la solución de "${c.id}" funciona y su orden no es ambiguo`, async () => {
      const expected = await run(c.solution)
      expect(expected.rows.length).toBeGreaterThan(0)
      expect(compareResults(expected, expected, c.ordered)).toEqual({ ok: true })
      if (c.ordered) {
        const keys = expected.rows.map((r) => c.orderKey!.map((i) => r[i]).join('|'))
        expect(new Set(keys).size, 'hay empates en las columnas de orden').toBe(keys.length)
        expect(c.solution).toMatch(/ORDER BY/i)
      }
      // Una consulta cualquiera no debe pasar el reto.
      expect(compareResults(await run('SELECT id FROM clientes'), expected, c.ordered).ok).toBe(false)
    })
  }

  it('acepta las columnas en otro orden y números con otro formato', async () => {
    const expected = await run(LAB_CHALLENGES.find((c) => c.id === 'todos-los-clientes')!.solution)
    expect(compareResults(await run('SELECT ciudad, nombre FROM clientes ORDER BY nombre'), expected, false)).toEqual({ ok: true })
    const resumen = await run(LAB_CHALLENGES.find((c) => c.id === 'resumen-ventas')!.solution)
    const sinRedondeo = await run('SELECT COUNT(*), SUM(total)::float8, AVG(total) FROM ventas')
    expect(compareResults(sinRedondeo, resumen, false)).toEqual({ ok: true })
  })

  it('detecta el orden incorrecto cuando el reto lo pide', async () => {
    const c = LAB_CHALLENGES.find((x) => x.id === 'ventas-marzo')!
    const expected = await run(c.solution)
    const inverso = await run(c.solution.replace('ORDER BY fecha', 'ORDER BY fecha DESC'))
    const v = compareResults(inverso, expected, true)
    expect(v.ok).toBe(false)
    expect(!v.ok && v.reason).toBe('order')
  })

  it('el ranking de clientes no tiene empates (RANK, DENSE_RANK y ROW_NUMBER coinciden)', async () => {
    const c = LAB_CHALLENGES.find((x) => x.id === 'ranking-clientes')!
    const expected = await run(c.solution)
    const conRowNumber = await run(c.solution.replace('RANK()', 'ROW_NUMBER()'))
    expect(compareResults(conRowNumber, expected, false)).toEqual({ ok: true })
  })
})
