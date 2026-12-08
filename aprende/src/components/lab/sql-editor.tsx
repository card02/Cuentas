'use client'

import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'
import { highlightSql } from '@/lib/sql-lab/highlight'

export type SqlEditorHandle = { insert: (text: string, caretOffset?: number) => void; focus: () => void }

/** Atajos para escribir SQL en el celular sin pelear con el teclado. */
const SNIPPETS: { label: string; text: string; caret?: number }[] = [
  { label: 'SELECT', text: 'SELECT ' },
  { label: 'FROM', text: 'FROM ' },
  { label: 'WHERE', text: 'WHERE ' },
  { label: '*', text: '*' },
  { label: ',', text: ', ' },
  { label: '=', text: ' = ' },
  { label: '>', text: ' > ' },
  { label: "' '", text: "''", caret: -1 },
  { label: 'AND', text: 'AND ' },
  { label: 'GROUP BY', text: 'GROUP BY ' },
  { label: 'ORDER BY', text: 'ORDER BY ' },
  { label: 'DESC', text: 'DESC' },
  { label: 'LIMIT', text: 'LIMIT ' },
  { label: 'JOIN', text: 'JOIN ' },
  { label: 'LEFT JOIN', text: 'LEFT JOIN ' },
  { label: 'ON', text: 'ON ' },
  { label: 'COUNT(*)', text: 'COUNT(*)' },
  { label: 'SUM( )', text: 'SUM()', caret: -1 },
  { label: 'AVG( )', text: 'AVG()', caret: -1 },
  { label: 'AS', text: 'AS ' },
  { label: 'IS NULL', text: 'IS NULL' },
  { label: 'HAVING', text: 'HAVING ' },
  { label: '( )', text: '()', caret: -1 },
  { label: ';', text: ';' },
]

export function SqlEditor({
  value,
  onChange,
  onRun,
  ref,
}: {
  value: string
  onChange: (v: string) => void
  onRun: () => void
  ref?: Ref<SqlEditorHandle>
}) {
  const area = useRef<HTMLTextAreaElement>(null)

  // El cuadro crece con el texto: así el resaltado de atrás siempre coincide y no hay doble scroll.
  useLayoutEffect(() => {
    const t = area.current
    if (!t) return
    t.style.height = '0px'
    t.style.height = `${Math.max(t.scrollHeight, 152)}px`
  }, [value])

  function insert(text: string, caretOffset = 0) {
    const t = area.current
    if (!t) return
    const start = t.selectionStart ?? value.length
    const end = t.selectionEnd ?? value.length
    const before = value.slice(0, start)
    const needsSpace = before.length > 0 && !/[\s(,.]$/.test(before) && /^[A-Za-z*(]/.test(text)
    const piece = (needsSpace ? ' ' : '') + text
    onChange(before + piece + value.slice(end))
    const pos = start + piece.length + caretOffset
    requestAnimationFrame(() => {
      t.focus({ preventScroll: true })
      t.setSelectionRange(pos, pos)
    })
  }

  useImperativeHandle(ref, () => ({ insert, focus: () => area.current?.focus() }))

  const shared = 'p-4 font-mono text-base leading-6 whitespace-pre-wrap [overflow-wrap:anywhere] [tab-size:2]'

  return (
    <div className="grid gap-2">
      <div className="relative overflow-hidden rounded-2xl border-2 bg-card focus-within:border-primary">
        <pre aria-hidden className={`pointer-events-none absolute inset-0 m-0 ${shared}`}>
          <code dangerouslySetInnerHTML={{ __html: `${highlightSql(value)}\n` }} />
        </pre>
        <textarea
          ref={area}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault()
              onRun()
            } else if (e.key === 'Tab' && !e.shiftKey) {
              e.preventDefault()
              insert('  ')
            }
          }}
          aria-label="Tu consulta SQL"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          className={`relative block w-full resize-none overflow-hidden bg-transparent text-transparent caret-foreground outline-none selection:bg-primary/25 [-webkit-text-fill-color:transparent] ${shared}`}
        />
      </div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="toolbar" aria-label="Atajos de SQL">
        {SNIPPETS.map((s) => (
          <button
            key={s.label}
            type="button"
            // pointerdown + preventDefault: el teclado del celular no se cierra al tocar un atajo.
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => insert(s.text, s.caret)}
            className="h-9 shrink-0 rounded-xl border-2 border-b-4 bg-card px-3 font-mono text-sm font-bold whitespace-nowrap active:translate-y-0.5 active:border-b-2"
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  )
}
