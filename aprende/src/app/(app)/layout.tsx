import Link from 'next/link'
import { Logo, LogoMark } from '@/components/logo'
import { BottomNav, SideNav } from '@/components/nav'
import { StreakChip, XpChip } from '@/components/stat-chips'
import { UserAvatar } from '@/components/user-avatar'
import { requireUser } from '@/server/auth/current'
import { getStatsFor } from '@/server/queries'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  const stats = await getStatsFor(user.id, user.timezone, user.dailyGoalXp)

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 border-r-2 px-4 py-6 md:flex">
        <Link href="/aprende" className="px-3">
          <Logo />
        </Link>
        <SideNav />
        <Link href="/perfil" className="mt-auto flex items-center gap-3 rounded-2xl p-3 hover:bg-muted">
          <UserAvatar user={user} size={44} />
          <span className="min-w-0">
            <span className="block truncate font-extrabold">{user.displayName}</span>
            <span className="block truncate text-sm text-muted-foreground">@{user.username}</span>
          </span>
        </Link>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="pt-safe sticky top-0 z-30 border-b-2 bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-4">
            <Link href="/aprende" className="md:hidden" aria-label="Inicio">
              <LogoMark size={34} />
            </Link>
            <div className="hidden text-sm font-bold text-muted-foreground md:block">
              Nivel {stats.level.level} · {stats.today.xp}/{stats.today.goal} XP hoy
            </div>
            <div className="flex items-center gap-1">
              <StreakChip days={stats.streak.current} active={stats.streak.activeToday} />
              <XpChip xp={stats.totalXp} />
              <Link href="/perfil" className="ml-1 rounded-full md:hidden" aria-label="Mi perfil">
                <UserAvatar user={user} size={34} />
              </Link>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-28 md:pb-12">{children}</main>
      </div>
      <BottomNav />
    </div>
  )
}
