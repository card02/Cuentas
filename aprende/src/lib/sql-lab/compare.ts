/**
 * Comparación de resultados del laboratorio SQL y mensajes de error en español.
 * Es lógica pura: se usa en el navegador y en las pruebas.
 */

export type Table = { columns: { name: string }[]; rows: (string | null)[][] }

export type Verdict =
  | { ok: true }
  | { ok: false; reason: 'error' | 'columns' | 'rows' | 'values' | 'order'; message: string }

const NUMBER = /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i

/** Normaliza un valor: 1500, 1500.0 y 1500.00 son iguales; los decimales se comparan a 2 cifras. */
export function normalizeCell(v: string | null): string {
  if (v === null) return '∅'
  const t = v.trim()
  if (NUMBER.test(t)) {
    const n = Math.round(Number(t) * 100) / 100
    return Object.is(n, -0) ? '0' : String(n)
  }
  return t
}

function signature(rows: (string | null)[][], col: number) {
  return rows
    .map((r) => normalizeCell(r[col] ?? null))
    .sort()
    .join('\u0001')
}

/**
 * Busca a qué columna del resultado corresponde cada columna esperada comparando sus valores.
 * Así "SELECT ciudad, nombre" cuenta igual que "SELECT nombre, ciudad".
 */
function matchColumns(actual: Table, expected: Table): number[] | null {
  const n = expected.columns.length
  if (actual.columns.length !== n) return null
  const actualSigs = actual.columns.map((_, i) => signature(actual.rows, i))
  const used = new Set<number>()
  const map: number[] = []
  for (let i = 0; i < n; i++) {
    const sig = signature(expected.rows, i)
    // Prefiere la misma posición si coincide; si no, la primera libre que coincida.
    const candidates = [i, ...actualSigs.keys()].filter((j) => !used.has(j) && actualSigs[j] === sig)
    const j = candidates[0]
    if (j === undefined) return null
    used.add(j)
    map.push(j)
  }
  return map
}

const rowKey = (row: (string | null)[]) => row.map(normalizeCell).join('\u0002')

export function compareResults(actual: Table, expected: Table, ordered: boolean): Verdict {
  const ec = expected.columns.length
  const ac = actual.columns.length
  if (ac !== ec) {
    return {
      ok: false,
      reason: 'columns',
      message: `Tu resultado tiene ${plural(ac, 'columna', 'columnas')} y se esperaban ${ec}.`,
    }
  }
  if (actual.rows.length !== expected.rows.length) {
    return {
      ok: false,
      reason: 'rows',
      message: `Tu resultado tiene ${plural(actual.rows.length, 'fila', 'filas')} y se esperaban ${expected.rows.length}.`,
    }
  }
  const map = matchColumns(actual, expected)
  if (!map) {
    return { ok: false, reason: 'values', message: 'Los valores no coinciden con el resultado esperado. Revisa las columnas y los filtros.' }
  }
  const aligned = actual.rows.map((r) => map.map((j) => r[j] ?? null))
  const a = aligned.map(rowKey)
  const e = expected.rows.map(rowKey)
  const sameMultiset = [...a].sort().join('\u0003') === [...e].sort().join('\u0003')
  if (!sameMultiset) {
    return { ok: false, reason: 'values', message: 'Algunas filas no coinciden con el resultado esperado. Revisa los filtros y los cálculos.' }
  }
  if (ordered && a.some((k, i) => k !== e[i])) {
    return { ok: false, reason: 'order', message: 'Los datos están bien, pero no en el orden que pide el reto. Revisa tu ORDER BY.' }
  }
  return { ok: true }
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

const ERRORS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^syntax error at or near "(.+)"$/, (m) => `Error de sintaxis cerca de "${m[1]}". Revisa comas, comillas y el orden de las cláusulas.`],
  [/^syntax error at end of input$/, () => 'La consulta está incompleta: falta algo al final.'],
  [/^column "(.+)" does not exist$/, (m) => `La columna "${m[1]}" no existe. Revisa el nombre en el esquema.`],
  [/^column (.+) does not exist$/, (m) => `La columna ${m[1]} no existe. Revisa el nombre en el esquema.`],
  [/^relation "(.+)" does not exist$/, (m) => `La tabla "${m[1]}" no existe. Las tablas son clientes, productos, ventas y detalle_venta.`],
  [/^missing FROM-clause entry for table "(.+)"$/, (m) => `Usas "${m[1]}." pero esa tabla o alias no está en el FROM ni en un JOIN.`],
  [/^column reference "(.+)" is ambiguous$/, (m) => `La columna "${m[1]}" existe en varias tablas: antepón el nombre o alias de la tabla (por ejemplo c.${m[1]}).`],
  [
    /^column "(.+)" must appear in the GROUP BY clause or be used in an aggregate function$/,
    (m) => `La columna ${m[1]} debe ir en el GROUP BY o dentro de una función de agregado como SUM o COUNT.`,
  ],
  [/^aggregate functions are not allowed in WHERE$/, () => 'No puedes usar SUM, COUNT, etc. en el WHERE: para filtrar grupos usa HAVING.'],
  [/^function (.+) does not exist$/, (m) => `La función ${m[1]} no existe (o no acepta esos tipos de datos).`],
  [/^operator does not exist: (.+)$/, (m) => `No se pueden comparar esos tipos de datos (${m[1]}). Revisa las comillas.`],
  [/^invalid input syntax for type (\w+): "(.*)"$/, (m) => `"${m[2]}" no es un valor válido para el tipo ${m[1]}.`],
  [/^division by zero$/, () => 'División entre cero. Usa NULLIF(divisor, 0) para evitarla.'],
  [/^cannot insert multiple commands into a prepared statement$/, () => 'Escribe una sola consulta a la vez (sin varios ;).'],
  [/^unterminated quoted string/, () => 'Falta cerrar una comilla simple.'],
  [/^subquery must return only one column$/, () => 'La subconsulta debe devolver una sola columna.'],
  [/^more than one row returned by a subquery used as an expression$/, () => 'La subconsulta devolvió varias filas donde solo se espera una.'],
  [/violates foreign key constraint/, () => 'Ese cambio rompería una relación entre tablas (clave foránea). En el laboratorio los cambios se deshacen de todos modos.'],
]

/** Traduce los errores más comunes de Postgres. Devuelve null si no hay traducción. */
export function translateError(message: string): string | null {
  for (const [re, fn] of ERRORS) {
    const m = message.match(re)
    if (m) return fn(m)
  }
  return null
}
