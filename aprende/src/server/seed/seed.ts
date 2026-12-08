import { and, eq, notInArray } from 'drizzle-orm'
import { areas as areaContent, topics as topicContent } from '../../../content'
import { type LessonContent, lessonId, stepId } from '../../../content/types'
import type { Db } from '../db/client'
import { areas, lessonSteps, lessons, topics } from '../db/schema'

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

/** Escribe una lección del código (fila y pasos). La usan la recarga y "restaurar" del editor. */
export async function writeCodeLesson(tx: Db | Tx, topicSlug: string, l: LessonContent, sort: number) {
  const id = lessonId(topicSlug, l.slug)
  const values = {
    id,
    topicSlug,
    sort,
    title: l.title,
    summary: l.summary,
    xp: l.xp ?? 10,
    minutes: l.minutes ?? 5,
    published: true,
    source: 'code',
    updatedAt: new Date(),
  }
  await tx.insert(lessons).values(values).onConflictDoUpdate({ target: lessons.id, set: values })
  await tx.delete(lessonSteps).where(eq(lessonSteps.lessonId, id))
  if (l.steps.length) {
    await tx
      .insert(lessonSteps)
      .values(l.steps.map((s, si) => ({ id: stepId(id, si), lessonId: id, sort: si, kind: s.kind, data: s })))
  }
}

/**
 * Copia el contenido de la carpeta content/ a la base de datos.
 * Es idempotente: se puede correr cada vez que cambie el contenido.
 * El progreso de los usuarios se conserva (va ligado al id de la lección).
 *
 * Lo que se creó o cambió en el editor de la app (source = 'editor') no se pisa:
 * - una lección editada conserva su versión;
 * - en un tema editado (datos u orden de lecciones) se respetan sus datos y su orden,
 *   y las lecciones nuevas del código se agregan al final.
 */
export async function seedContent(db: Db) {
  let lessonCount = 0
  let stepCount = 0
  await db.transaction(async (tx) => {
    for (const [i, a] of areaContent.entries()) {
      await tx
        .insert(areas)
        .values({ slug: a.slug, title: a.title, description: a.description, sort: i })
        .onConflictDoUpdate({ target: areas.slug, set: { title: a.title, description: a.description, sort: i } })
    }

    for (const [ti, t] of topicContent.entries()) {
      const [existing] = await tx.select({ source: topics.source }).from(topics).where(eq(topics.slug, t.slug))
      const editorTopic = existing?.source === 'editor'
      if (!editorTopic) {
        const values = {
          slug: t.slug,
          areaSlug: t.area,
          title: t.title,
          tagline: t.tagline,
          description: t.description,
          icon: t.icon,
          color: t.color,
          sort: ti,
          published: true,
          source: 'code',
        }
        await tx.insert(topics).values(values).onConflictDoUpdate({ target: topics.slug, set: values })
      }

      // Lecciones del código que se quitaron de este tema (las del editor se quedan).
      const ids = t.lessons.map((l) => lessonId(t.slug, l.slug))
      await tx
        .delete(lessons)
        .where(
          and(eq(lessons.topicSlug, t.slug), eq(lessons.source, 'code'), ids.length ? notInArray(lessons.id, ids) : undefined),
        )

      const current = await tx
        .select({ id: lessons.id, sort: lessons.sort, source: lessons.source })
        .from(lessons)
        .where(eq(lessons.topicSlug, t.slug))
      const byId = new Map(current.map((r) => [r.id, r]))
      let nextSort = current.reduce((m, r) => Math.max(m, r.sort + 1), 0)

      for (const [li, l] of t.lessons.entries()) {
        const id = lessonId(t.slug, l.slug)
        const row = byId.get(id)
        lessonCount++
        stepCount += l.steps.length
        if (row?.source === 'editor') continue
        const sort = editorTopic ? (row ? row.sort : nextSort++) : li
        await writeCodeLesson(tx, t.slug, l, sort)
      }
    }

    // Temas del código que se quitaron del contenido: se ocultan (no se borran, para no perder el progreso).
    const slugs = topicContent.map((t) => t.slug)
    if (slugs.length) {
      await tx
        .update(topics)
        .set({ published: false })
        .where(and(eq(topics.source, 'code'), notInArray(topics.slug, slugs)))
    }
  })
  return { areas: areaContent.length, topics: topicContent.length, lessons: lessonCount, steps: stepCount }
}

/** Lecciones del código, para que el editor sepa cuáles se pueden restaurar. */
export function findCodeLesson(id: string) {
  for (const t of topicContent) {
    const index = t.lessons.findIndex((l) => lessonId(t.slug, l.slug) === id)
    if (index >= 0) return { topic: t, lesson: t.lessons[index]!, index }
  }
  return null
}

export function isCodeTopic(slug: string) {
  return topicContent.some((t) => t.slug === slug)
}

