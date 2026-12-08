import { topicIcon } from '@/lib/topic-icons'
import { cn } from '@/lib/utils'

/** Icono del tema dentro de un cuadro con su color. */
export function TopicIcon({
  icon,
  color,
  size = 48,
  className,
  solid = false,
}: {
  icon: string
  color: string
  size?: number
  className?: string
  solid?: boolean
}) {
  const Icon = topicIcon(icon)
  return (
    <span
      className={cn('inline-grid shrink-0 place-items-center rounded-2xl', className)}
      style={{
        width: size,
        height: size,
        backgroundColor: solid ? color : `color-mix(in oklab, ${color} 16%, transparent)`,
        color: solid ? '#fff' : color,
      }}
      aria-hidden
    >
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={2.4} />
    </span>
  )
}
