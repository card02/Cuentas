import type { AreaContent, TopicContent } from './types'
import { claude } from './topics/claude'
import { claudeCode } from './topics/claude-code'
import { etl } from './topics/etl'
import { mcp } from './topics/mcp'
import { modelado } from './topics/modelado'
import { powerbi } from './topics/powerbi'
import { sql } from './topics/sql'
import { tableros } from './topics/tableros'

/**
 * Catálogo de contenido. Para agregar un tema nuevo:
 *  1. Crea content/topics/<tema>.ts (copia uno existente como plantilla).
 *  2. Agrégalo a la lista `topics` de abajo (el orden de la lista es el orden en la app).
 *  3. Si usa imágenes, ponlas en public/ilustraciones/.
 *  4. Corre `npm test` (revisa que el contenido esté bien armado) y `npm run db:setup`.
 *     En producción la carga se hace sola al desplegar.
 * Para una nueva área (por ejemplo "Finanzas"), agrégala a `areas` y usa su slug en el tema.
 */
export const areas: AreaContent[] = [
  {
    slug: 'datos',
    title: 'Datos y Business Intelligence',
    description: 'Consultas, ETL, modelos y tableros para convertir datos en decisiones.',
  },
  {
    slug: 'ia',
    title: 'Inteligencia artificial con Claude',
    description: 'Trabaja con Claude, automatiza con Claude Code y conecta herramientas con MCP.',
  },
]

export const topics: TopicContent[] = [powerbi, sql, etl, modelado, tableros, claude, claudeCode, mcp]
