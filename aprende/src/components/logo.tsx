import { cn } from '@/lib/utils'

export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={cn('shrink-0', className)} aria-hidden>
      <rect width="64" height="64" rx="18" fill="var(--primary)" />
      <path d="M32 13 L49 47 H40.5 L32 29.5 L23.5 47 H15 Z" fill="#fff" />
      <circle cx="32" cy="45" r="5" fill="var(--xp)" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-2xl font-black tracking-tight">Aprende</span>
    </span>
  )
}
