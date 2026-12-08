import { describe, expect, it } from 'vitest'
import { highlightSql } from './highlight'

describe('highlightSql', () => {
  it('marca palabras clave, funciones, textos, números y comentarios', () => {
    const html = highlightSql("select count(*) from ventas where total > 10 and ciudad = 'Cobán' -- nota")
    expect(html).toContain('<span class="sql-keyword">select</span>')
    expect(html).toContain('<span class="sql-function">count</span>')
    expect(html).toContain('<span class="sql-number">10</span>')
    expect(html).toContain(`<span class="sql-string">'Cobán'</span>`)
    expect(html).toContain('<span class="sql-comment">-- nota</span>')
  })

  it('escapa HTML y conserva el texto exacto', () => {
    const sql = "SELECT '<b>' AS x, a<b FROM t\n  WHERE \"col\" & 1"
    const html = highlightSql(sql)
    expect(html).not.toMatch(/<b>/)
    const text = html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    expect(text).toBe(sql)
  })
})
