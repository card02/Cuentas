import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { TopicIcon } from '@/components/topic-icon'
import { Progress } from '@/components/ui/progress'

type TopicSummary = {
  slug: string
  title: string
  tagline: string
  icon: string
  color: string
  lessonCount: number
  completedCount: number
  pct: number
}

export function TopicCard({ topic }: { topic: TopicSummary }) {
  const done = topic.lessonCount > 0 && topic.completedCount === topic.lessonCount
  return (
    <Link
      href={`/aprende/${topic.slug}`}
      className="press group flex items-center gap-4 rounded-3xl border-2 bg-card p-4 transition-colors hover:bg-muted/50"
    >
      <TopicIcon icon={topic.icon} color={topic.color} size={56} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-lg font-extrabold">{topic.title}</h3>
          <span className="shrink-0 text-sm font-bold text-muted-foreground">
            {done ? '¡Completo!' : `${topic.completedCount}/${topic.lessonCount}`}
          </span>
        </div>
        <p className="truncate text-sm text-muted-foreground">{topic.tagline}</p>
        <Progress value={topic.pct} color={topic.color} className="mt-2.5 h-2.5" label={`Avance en ${topic.title}`} />
      </div>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}
