import { KeyRound, Link2 } from 'lucide-react'
import type { LabTable } from '@content/lab/tienda'

/** Tablas y columnas de la tienda. Con onInsert, tocar un nombre lo escribe en el editor. */
export function SchemaView({ tables, onInsert }: { tables: LabTable[]; onInsert?: (text: string) => void }) {
  const Name = ({ text, className }: { text: string; className: string }) =>
    onInsert ? (
      <button type="button" onClick={() => onInsert(text)} className={`${className} rounded-md text-left hover:bg-accent`}>
        {text}
      </button>
    ) : (
      <span className={className}>{text}</span>
    )
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {tables.map((t) => (
        <section key={t.name} className="rounded-2xl border-2 bg-card p-3">
          <h3>
            <Name text={t.name} className="font-mono text-base font-black text-primary" />
          </h3>
          <p className="mb-2 text-xs text-muted-foreground">{t.description}</p>
          <ul className="grid gap-1">
            {t.columns.map((c) => (
              <li key={c.name} className="flex items-center gap-2 text-sm">
                {c.note === 'clave primaria' ? (
                  <KeyRound className="size-3.5 shrink-0 text-xp" aria-label="Clave primaria" />
                ) : c.note?.startsWith('→') ? (
                  <Link2 className="size-3.5 shrink-0 text-primary" aria-label="Clave foránea" />
                ) : (
                  <span className="size-3.5 shrink-0" />
                )}
                <Name text={c.name} className="font-mono font-bold" />
                <span className="font-mono text-xs text-muted-foreground">{c.type}</span>
                {c.note && c.note !== 'clave primaria' && <span className="ml-auto text-xs text-muted-foreground">{c.note}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
