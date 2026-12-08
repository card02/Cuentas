import { ChevronRight, EyeOff } from 'lucide-react'
import Link from 'next/link'
import { TopicForm } from '@/components/admin/topic-form'
import { TopicIcon } from '@/components/topic-icon'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { plural } from '@/lib/utils'
import { listTopicsAdmin } from '@/server/services/admin'

export default async function AdminHome() {
  const { topics, areas } = await listTopicsAdmin()
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-black">Temas</h1>
        <p className="mt-1 text-muted-foreground">
          Crea temas y lecciones sin tocar código. Lo que cambies aquí se respeta aunque se recargue el contenido de la app.
        </p>
      </div>

      <ul className="grid gap-3" data-testid="admin-topics">
        {topics.map((t) => (
          <li key={t.slug}>
            <Link href={`/admin/temas/${t.slug}`} className="flex items-center gap-3 rounded-3xl border-2 bg-card p-3 hover:bg-muted">
              <TopicIcon icon={t.icon} color={t.color} size={44} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-extrabold">
                  <span className="truncate">{t.title}</span>
                  {!t.published && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-black text-muted-foreground">
                      <EyeOff className="size-3" /> Oculto
                    </span>
                  )}
                </span>
                <span className="block truncate text-sm text-muted-foreground">
                  {plural(t.lessons, 'lección', 'lecciones')}
                  {t.drafts > 0 && ` · ${plural(t.drafts, 'borrador', 'borradores')}`}
                  {t.source === 'editor' && ' · editado'}
                </span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>

      <Card>
        <CardHeader>
          <CardTitle>Nuevo tema</CardTitle>
          <CardDescription>Aparece en la app cuando tenga al menos una lección publicada.</CardDescription>
        </CardHeader>
        <CardContent>
          <TopicForm areas={areas} />
        </CardContent>
      </Card>
    </div>
  )
}
