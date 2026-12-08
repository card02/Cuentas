import { cn } from '@/lib/utils'

export function Progress({
  value,
  className,
  color,
  label,
}: {
  value: number
  className?: string
  color?: string
  label?: string
}) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      aria-label={label}
      className={cn('relative h-3 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
        style={{ width: `${v}%`, ...(color ? { backgroundColor: color } : {}) }}
      >
        <div className="mx-2 mt-[3px] h-[3px] rounded-full bg-white/30" />
      </div>
    </div>
  )
}

/** Anillo de progreso (meta diaria). */
export function ProgressRing({
  value,
  size = 64,
  stroke = 7,
  color = 'var(--xp)',
  children,
  label,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  children?: React.ReactNode
  label?: string
}) {
  const v = Math.max(0, Math.min(100, value))
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
