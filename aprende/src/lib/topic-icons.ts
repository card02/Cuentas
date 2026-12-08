import {
  BookOpen,
  Boxes,
  ChartColumn,
  Database,
  LayoutDashboard,
  Plug,
  Sparkles,
  Terminal,
  Workflow,
  type LucideIcon,
} from 'lucide-react'

/** Iconos disponibles para los temas (el contenido los referencia por nombre). */
export const TOPIC_ICONS: Record<string, LucideIcon> = {
  'chart-column': ChartColumn,
  database: Database,
  workflow: Workflow,
  'layout-dashboard': LayoutDashboard,
  plug: Plug,
  sparkles: Sparkles,
  terminal: Terminal,
  book: BookOpen,
  boxes: Boxes,
}

export function topicIcon(name: string): LucideIcon {
  return TOPIC_ICONS[name] ?? BookOpen
}
