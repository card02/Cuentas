import { Fragment, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Formato ligero y seguro (sin HTML): **negrita**, `código`,
 * párrafos separados por línea en blanco, viñetas con "- " y listas numeradas con "1. ".
 */
function inline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((p, i) => {
    const key = `${keyPrefix}-${i}`
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={key} className="font-extrabold">{p.slice(2, -2)}</strong>
    if (p.startsWith('`') && p.endsWith('`'))
      return (
        <code key={key} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.9em] text-accent-foreground">
          {p.slice(1, -1)}
        </code>
      )
    return <Fragment key={key}>{p}</Fragment>
  })
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks = text.split(/\n\s*\n/)
  return (
    <div className={cn('grid gap-3 leading-relaxed', className)}>
      {blocks.map((block, bi) => {
        const lines = block.split('\n')
        if (lines.every((l) => l.trim().startsWith('- '))) {
          return (
            <ul key={bi} className="grid gap-2">
              {lines.map((l, li) => (
                <li key={li} className="flex gap-2.5">
                  <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                  <span>{inline(l.trim().slice(2), `${bi}-${li}`)}</span>
                </li>
              ))}
            </ul>
          )
        }
        if (lines.every((l) => /^\d+\.\s/.test(l.trim()))) {
          return (
            <ol key={bi} className="grid gap-2">
              {lines.map((l, li) => {
                const [, n, rest] = l.trim().match(/^(\d+)\.\s+(.*)$/)!
                return (
                  <li key={li} className="flex gap-2.5">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-black text-accent-foreground" aria-hidden>
                      {n}
                    </span>
                    <span>{inline(rest!, `${bi}-${li}`)}</span>
                  </li>
                )
              })}
            </ol>
          )
        }
        return (
          <p key={bi}>
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {inline(l, `${bi}-${li}`)}
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}

/** Solo formato en línea (para enunciados cortos). */
export function InlineText({ text }: { text: string }) {
  return <>{inline(text, 'i')}</>
}
