import {
  BookOpen,
  Boxes,
  Brain,
  ChartColumn,
  Cloud,
  Code,
  Database,
  FileSpreadsheet,
  GitBranch,
  LayoutDashboard,
  Lightbulb,
  Plug,
  Shield,
  Sparkles,
  Table,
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
  'file-spreadsheet': FileSpreadsheet,
  table: Table,
  brain: Brain,
  code: Code,
  cloud: Cloud,
  shield: Shield,
  lightbulb: Lightbulb,
  'git-branch': GitBranch,
}

export function topicIcon(name: string): LucideIcon {
  return TOPIC_ICONS[name] ?? BookOpen
}
