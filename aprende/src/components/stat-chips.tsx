import { Flame, Gem } from 'lucide-react'
import { cn } from '@/lib/utils'

export function StreakChip({ days, active, className }: { days: number; active: boolean; className?: string }) {
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-xl px-2 py-1 font-black', active ? 'text-streak' : 'text-muted-foreground', className)}
      title={active ? 'Racha activa hoy' : 'Completa una lección hoy para mantener tu racha'}
      aria-label={`Racha de ${days} ${days === 1 ? 'día' : 'días'}`}
    >
      <Flame className={cn('size-6', active && 'fill-current')} strokeWidth={2.4} />
      {days}
    </span>
  )
}

export function XpChip({ xp, className }: { xp: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-xl px-2 py-1 font-black text-xp', className)} aria-label={`${xp} puntos de experiencia`}>
      <Gem className="size-6 fill-current/20" strokeWidth={2.4} />
      {xp.toLocaleString('es')}
    </span>
  )
}
