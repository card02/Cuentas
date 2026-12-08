import { cn } from '@/lib/utils'

export const LANG_LABEL: Record<string, string> = {
  sql: 'SQL',
  dax: 'DAX',
  m: 'Power Query (M)',
  ts: 'TypeScript',
  python: 'Python',
  bash: 'Terminal',
  json: 'JSON',
  text: 'Prompt',
}

export function CodeBlock({ code, lang, className }: { code: string; lang?: string; className?: string }) {
  return (
    <figure className={cn('overflow-hidden rounded-2xl bg-[#1e1b2e] text-[#ece9ff] dark:bg-black/40', className)}>
      {lang && (
        <figcaption className="border-b border-white/10 px-4 py-2 text-xs font-bold tracking-wider text-white/60 uppercase">
          {LANG_LABEL[lang] ?? lang}
        </figcaption>
      )}
      <pre className="no-scrollbar overflow-x-auto p-4 font-mono text-[13px] leading-relaxed sm:text-sm">
        <code>{code}</code>
      </pre>
    </figure>
  )
}
