import { avatarUrl, cn, initials } from '@/lib/utils'

type AvatarUser = { id: string; displayName: string; avatarUpdatedAt: Date | string | null }

export function UserAvatar({ user, size = 40, className }: { user: AvatarUser; size?: number; className?: string }) {
  const src = avatarUrl(user)
  return (
    <span
      className={cn('relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-primary-foreground', className)}
      style={{ width: size, height: size, fontSize: Math.max(12, size * 0.38) }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`Foto de ${user.displayName}`} className="size-full object-cover" width={size} height={size} />
      ) : (
        <span className="font-extrabold" aria-label={user.displayName}>
          {initials(user.displayName)}
        </span>
      )}
    </span>
  )
}
