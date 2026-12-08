import { describe, expect, it } from 'vitest'
import { compareResults, normalizeCell, translateError } from './compare'

const t = (rows: (string | null)[][], cols = rows[0]?.length ?? 1) => ({
  columns: Array.from({ length: cols }, (_, i) => ({ name: `c${i}` })),
  rows,
})

describe('normalizeCell', () => {
  it('trata igual los números con distinto formato', () => {
    expect(normalizeCell('1500')).toBe(normalizeCell('1500.00'))
    expect(normalizeCell('2545.000000')).toBe('2545')
    expect(normalizeCell('7403.6363636')).toBe('7403.64')
    expect(normalizeCell(null)).not.toBe(normalizeCell('NULL'))
    expect(normalizeCell(' Ana ')).toBe('Ana')
  })
})

describe('compareResults', () => {
  it('explica diferencias de columnas y filas', () => {
    expect(compareResults(t([['a', 'b']]), t([['a']]), false)).toMatchObject({ ok: false, reason: 'columns' })
    expect(compareResults(t([['a'], ['b']]), t([['a']]), false)).toMatchObject({ ok: false, reason: 'rows' })
    expect(compareResults(t([['a'], ['c']]), t([['a'], ['b']]), false)).toMatchObject({ ok: false, reason: 'values' })
  })

  it('ignora el orden de filas salvo que se pida', () => {
    const a = t([['1'], ['2']])
    const b = t([['2'], ['1']])
    expect(compareResults(a, b, false)).toEqual({ ok: true })
    expect(compareResults(a, b, true)).toMatchObject({ ok: false, reason: 'order' })
  })

  it('acepta columnas en otro orden', () => {
    expect(compareResults(t([['Ana', '10'], ['Luis', '20']]), t([['10', 'Ana'], ['20', 'Luis']]), true)).toEqual({ ok: true })
  })
})

describe('translateError', () => {
  it('traduce los errores más comunes', () => {
    expect(translateError('syntax error at or near "FORM"')).toContain('FORM')
    expect(translateError('column "nombr" does not exist')).toContain('nombr')
    expect(translateError('relation "cliente" does not exist')).toContain('clientes, productos')
    expect(translateError('column "c.nombre" must appear in the GROUP BY clause or be used in an aggregate function')).toContain('GROUP BY')
    expect(translateError('algo raro')).toBeNull()
  })
})
