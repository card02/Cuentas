import type { QueryResult } from '@/lib/sql-lab/protocol'
import { cn } from '@/lib/utils'

const NUMERIC_TYPES = new Set([20, 21, 23, 26, 700, 701, 790, 1700])
const SHOW_ROWS = 100

/** Tabla de resultados con encabezado fijo y desplazamiento horizontal en el celular. */
export function ResultsTable({ result, caption }: { result: Pick<QueryResult, 'columns' | 'rows' | 'rowCount' | 'affected'>; caption?: string }) {
  if (result.columns.length === 0) {
    return (
      <p className="rounded-2xl border-2 bg-card p-4 text-sm font-semibold text-muted-foreground">
        La consulta se ejecutó{result.affected ? ` y afectó ${result.affected} filas` : ''}. En el laboratorio los cambios se
        deshacen solos para que los datos sigan iguales.
      </p>
    )
  }
  const rows = result.rows.slice(0, SHOW_ROWS)
  return (
    <div className="grid gap-1.5">
      <div className="max-h-[22rem] overflow-auto rounded-2xl border-2 bg-card">
        <table className="w-full border-collapse text-left text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="sticky top-0 z-10 bg-muted">
            <tr>
              {result.columns.map((c, i) => (
                <th
                  key={i}
                  scope="col"
                  className={cn('px-3 py-2 font-mono text-xs font-bold whitespace-nowrap', NUMERIC_TYPES.has(c.typeId) && 'text-right')}
                >
                  {c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} className="border-t">
                {row.map((v, i) => (
                  <td
                    key={i}
                    className={cn(
                      'px-3 py-2 whitespace-nowrap',
                      NUMERIC_TYPES.has(result.columns[i]?.typeId ?? 0) && 'text-right font-mono tabular-nums',
                      v === null && 'text-muted-foreground italic',
                    )}
                  >
                    {v ?? 'NULL'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-4 text-sm font-semibold text-muted-foreground">La consulta no devolvió filas.</p>}
      </div>
      {result.rowCount > rows.length && (
        <p className="text-xs font-semibold text-muted-foreground">
          Mostrando {rows.length} de {result.rowCount} filas.
        </p>
      )}
    </div>
  )
}
