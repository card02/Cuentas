import { Crown, Database, Flame, Footprints, Gem, Lock, Repeat, Sparkles, Star, Trophy, type LucideIcon } from 'lucide-react'
import type { AchievementIcon, AchievementView } from '@/lib/achievements'
import { cn } from '@/lib/utils'

const ICONS: Record<AchievementIcon, LucideIcon> = {
  footprints: Footprints,
  sparkles: Sparkles,
  flame: Flame,
  trophy: Trophy,
  gem: Gem,
  database: Database,
  repeat: Repeat,
  crown: Crown,
  star: Star,
}

export function AchievementBadge({ a, size = 64 }: { a: Pick<AchievementView, 'icon' | 'color' | 'unlockedAt'>; size?: number }) {
  const Icon = ICONS[a.icon]
  const unlocked = !!a.unlockedAt
  return (
    <span
      className={cn('relative inline-grid shrink-0 place-items-center rounded-full border-4', unlocked ? 'text-white' : 'bg-muted text-muted-foreground')}
      style={{
        width: size,
        height: size,
        ...(unlocked
          ? { backgroundColor: a.color, borderColor: `color-mix(in oklab, ${a.color} 55%, white)` }
          : { borderColor: 'var(--border)' }),
      }}
      aria-hidden
    >
      <Icon style={{ width: size * 0.45, height: size * 0.45 }} strokeWidth={2.4} />
      {!unlocked && (
        <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border-2 bg-card">
          <Lock className="size-3.5" strokeWidth={3} />
        </span>
      )}
    </span>
  )
}

const dateFmt = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' })

/** Galería de logros con su avance. */
export function AchievementGrid({ items }: { items: AchievementView[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((a) => {
        const unlocked = !!a.unlockedAt
        return (
          <li
            key={a.id}
            className={cn('flex flex-col items-center gap-2 rounded-2xl border-2 bg-card p-3 text-center', !unlocked && 'opacity-80')}
          >
            <AchievementBadge a={a} />
            <div className="grid gap-0.5">
              <p className="leading-tight font-extrabold">{a.title}</p>
              <p className="text-xs leading-snug text-muted-foreground">{a.description}</p>
            </div>
            {unlocked ? (
              <p className="mt-auto text-xs font-bold text-success-strong">{dateFmt.format(new Date(a.unlockedAt!))}</p>
            ) : (
              <div className="mt-auto grid w-full gap-1">
                <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={a.current} aria-valuemax={a.goal} aria-label={a.title}>
                  <div className="h-full rounded-full" style={{ width: `${(a.current / a.goal) * 100}%`, backgroundColor: a.color }} />
                </div>
                <p className="text-xs font-bold text-muted-foreground tabular-nums">
                  {a.current} / {a.goal}
                </p>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Avisos de logros recién desbloqueados (pantallas de resultado). */
export function NewAchievements({ items }: { items: AchievementView[] }) {
  if (items.length === 0) return null
  return (
    <ul className="grid w-full gap-2" aria-label="Logros nuevos">
      {items.map((a) => (
        <li key={a.id} className="flex animate-pop items-center gap-3 rounded-2xl border-2 bg-card p-3 text-left">
          <AchievementBadge a={a} size={48} />
          <div className="min-w-0">
            <p className="text-xs font-black tracking-wider uppercase" style={{ color: a.color }}>
              ¡Nuevo logro!
            </p>
            <p className="font-extrabold">{a.title}</p>
            <p className="text-sm text-muted-foreground">{a.description}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
