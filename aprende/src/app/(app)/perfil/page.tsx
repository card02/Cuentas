import { CalendarDays, Flame, Gem, GraduationCap, Mail, PencilRuler, Trophy } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { AchievementGrid } from '@/components/achievements'
import { AvatarUploader } from '@/components/profile/avatar-uploader'
import { GoogleConnection, LogoutButton, PasswordForm, Preferences, ProfileForm } from '@/components/profile/profile-forms'
import { Reminders } from '@/components/profile/reminders'
import { TopicIcon } from '@/components/topic-icon'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { plural } from '@/lib/utils'
import { requireUser } from '@/server/auth/current'
import { getStatsFor } from '@/server/queries'
import { listAchievements } from '@/server/services/achievements'
import { getTopicProgress } from '@/server/services/stats'
import { googleEnabled } from '@/server/auth/google'
import { pushConfigured, vapidPublicKey } from '@/server/services/reminders'
import { getAccountSecurity, getUser, isAdmin } from '@/server/services/users'

export const metadata: Metadata = { title: 'Mi perfil' }

const GOOGLE_MESSAGES: Record<string, { ok: boolean; text: string }> = {
  conectada: { ok: true, text: 'Listo: tu cuenta de Google quedó conectada.' },
  'no-configurado': { ok: false, text: 'El inicio con Google todavía no está configurado en este servidor.' },
  'google-en-otra-cuenta': { ok: false, text: 'Esa cuenta de Google ya está conectada a otro usuario.' },
  'ya-conectada': { ok: false, text: 'Ya tienes una cuenta de Google conectada.' },
  'google-cancelado': { ok: false, text: 'Cancelaste la conexión con Google.' },
}

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const session = await requireUser()
  const { google: googleStatus } = await searchParams
  const [user, stats, topics, achievements, security] = await Promise.all([
    getUser(session.id),
    getStatsFor(session.id, session.timezone, session.dailyGoalXp),
    getTopicProgress(session.id),
    listAchievements(session),
    getAccountSecurity(session.id),
  ])
  const googleMessage = googleStatus ? (GOOGLE_MESSAGES[googleStatus] ?? { ok: false, text: 'No se pudo conectar con Google. Intenta de nuevo.' }) : null
  const showGoogle = googleEnabled() || security.google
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

      <Card id="recordatorios" className="scroll-mt-24">
        <CardHeader>
          <CardTitle>Recordatorios</CardTitle>
          <CardDescription>Una notificación al día para no perder la racha.</CardDescription>
        </CardHeader>
        <CardContent>
          <Reminders hour={user.reminderHour} configured={pushConfigured()} publicKey={vapidPublicKey()} timezone={user.timezone} />
        </CardContent>
      </Card>

      <Card id="seguridad" className="scroll-mt-24">
        <CardHeader>
          <CardTitle>Seguridad</CardTitle>
          <CardDescription>
            {security.hasPassword ? 'Al cambiar la contraseña se cierran tus otras sesiones.' : 'Tu cuenta todavía no tiene contraseña.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          {googleMessage && (
            <p
              role="status"
              className={
                googleMessage.ok
                  ? 'rounded-2xl bg-success-soft p-3 text-center font-bold text-success-strong'
                  : 'rounded-2xl bg-danger-soft p-3 text-center font-bold text-danger-strong'
              }
            >
              {googleMessage.text}
            </p>
          )}
          {showGoogle && <GoogleConnection connected={security.google} canDisconnect={security.hasPassword} />}
          <PasswordForm hasPassword={security.hasPassword} />
        </CardContent>
      </Card>

      {isAdmin(session) && (
        <Link
          href="/admin"
          className="press flex items-center justify-between rounded-3xl border-2 bg-card p-4 font-extrabold hover:bg-muted"
          data-testid="admin-link"
        >
          <span className="inline-flex items-center gap-2">
            <PencilRuler className="size-5 text-primary" /> Editor de contenido
          </span>
          <span aria-hidden>→</span>
        </Link>
      )}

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
