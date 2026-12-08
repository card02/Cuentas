import { CalendarDays, Flame, Gem, GraduationCap, Mail, Trophy } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { AchievementGrid } from '@/components/achievements'
import { AvatarUploader } from '@/components/profile/avatar-uploader'
import { LogoutButton, PasswordForm, Preferences, ProfileForm } from '@/components/profile/profile-forms'
import { TopicIcon } from '@/components/topic-icon'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { plural } from '@/lib/utils'
import { requireUser } from '@/server/auth/current'
import { getStatsFor } from '@/server/queries'
import { listAchievements } from '@/server/services/achievements'
import { getTopicProgress } from '@/server/services/stats'
import { getUser } from '@/server/services/users'

export const metadata: Metadata = { title: 'Mi perfil' }

export default async function ProfilePage() {
  const session = await requireUser()
  const [user, stats, topics, achievements] = await Promise.all([
    getUser(session.id),
    getStatsFor(session.id, session.timezone, session.dailyGoalXp),
    getTopicProgress(session.id),
    listAchievements(session),
  ])
  const unlockedCount = achievements.filter((a) => a.unlockedAt).length
  const since = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric', timeZone: user.timezone }).format(user.createdAt)

  return (
    <div className="grid gap-5">
      <Card className="overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-primary to-[oklch(0.7_0.17_330)]" />
        <CardContent className="-mt-16 grid justify-items-center gap-3 text-center">
          <AvatarUploader user={user} />
          <div>
            <h1 className="text-2xl font-black">{user.displayName}</h1>
            <p className="font-bold text-muted-foreground">@{user.username}</p>
          </div>
          {user.bio && <p className="max-w-sm text-pretty">{user.bio}</p>}
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="size-4" /> {user.email}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4" /> Desde {since}
            </span>
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-3">
        <h2 className="text-xl font-black">Estadísticas</h2>
        <div className="grid grid-cols-2 gap-3">
          <StatCard icon={Flame} color="var(--streak)" value={plural(stats.streak.current, 'día', 'días')} label={`Racha · mejor: ${stats.streak.best}`} />
          <StatCard icon={Gem} color="var(--xp)" value={stats.totalXp.toLocaleString('es')} label="XP total" />
          <StatCard icon={GraduationCap} color="var(--success)" value={String(stats.lessonsCompleted)} label="Lecciones completadas" />
          <div className="rounded-3xl border-2 bg-card p-4">
            <div className="flex items-center gap-2">
              <Trophy className="size-6 text-primary" />
              <span className="text-xl font-black">Nivel {stats.level.level}</span>
            </div>
            <Progress value={stats.level.pct} className="mt-3 h-2.5" label="Avance al siguiente nivel" />
            <p className="mt-1.5 text-xs font-bold text-muted-foreground">
              {stats.level.needed - stats.level.inLevel} XP para el nivel {stats.level.level + 1}
            </p>
          </div>
        </div>
      </section>

      <section id="logros" className="grid scroll-mt-24 gap-3">
        <div className="flex items-end justify-between gap-2">
          <h2 className="text-xl font-black">Logros</h2>
          <span className="text-sm font-bold text-muted-foreground tabular-nums">
            {unlockedCount}/{achievements.length}
          </span>
        </div>
        <AchievementGrid items={achievements} />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Avance por tema</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-4">
            {topics.map((t) => (
              <li key={t.slug}>
                <Link href={`/aprende/${t.slug}`} className="flex items-center gap-3">
                  <TopicIcon icon={t.icon} color={t.color} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between text-sm font-extrabold">
                      <span className="truncate">{t.title}</span>
                      <span className="text-muted-foreground">
                        {t.done}/{t.total}
                      </span>
                    </span>
                    <Progress value={t.total ? (t.done / t.total) * 100 : 0} color={t.color} className="mt-1.5 h-2.5" label={`Avance en ${t.title}`} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Editar perfil</CardTitle>
          <CardDescription>Tu nombre, usuario y correo.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm user={user} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preferencias</CardTitle>
        </CardHeader>
        <CardContent>
          <Preferences user={user} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Seguridad</CardTitle>
          <CardDescription>Al cambiar la contraseña se cierran tus otras sesiones.</CardDescription>
        </CardHeader>
        <CardContent>
          <PasswordForm />
        </CardContent>
      </Card>

      <LogoutButton />
    </div>
  )
}

function StatCard({ icon: Icon, color, value, label }: { icon: typeof Flame; color: string; value: string; label: string }) {
  return (
    <div className="rounded-3xl border-2 bg-card p-4">
      <div className="flex items-center gap-2">
        <Icon className="size-6" style={{ color }} />
        <span className="text-xl font-black">{value}</span>
      </div>
      <p className="mt-1 text-sm font-bold text-muted-foreground">{label}</p>
    </div>
  )
}
