import { cn } from '@/lib/utils'

export function WeekActivity({ days, goal }: { days: { date: string; xp: number }[]; goal: number }) {
  const max = Math.max(goal, ...days.map((d) => d.xp), 1)
  const today = days[days.length - 1]?.date
  return (
    <div className="grid grid-cols-7 items-end gap-2" role="img" aria-label="XP ganado en los últimos 7 días">
      {days.map((d) => {
        const label = new Date(`${d.date}T12:00:00Z`).toLocaleDateString('es', { weekday: 'narrow', timeZone: 'UTC' })
        const reached = d.xp >= goal
        return (
          <div key={d.date} className="grid justify-items-center gap-1.5">
            <span className="text-[11px] font-bold text-muted-foreground tabular-nums">{d.xp || ''}</span>
            <div className="flex h-20 w-full items-end overflow-hidden rounded-lg bg-muted">
              <div
                className={cn('w-full rounded-lg transition-[height] duration-700', reached ? 'bg-xp' : 'bg-primary/70')}
                style={{ height: `${Math.max(d.xp ? 8 : 0, (d.xp / max) * 100)}%` }}
              />
            </div>
            <span className={cn('text-xs font-extrabold uppercase', d.date === today ? 'text-primary' : 'text-muted-foreground')}>
              {label}
            </span>
          </div>
        )
      })}
    </div>
  )
}
