import { and, eq, notInArray } from 'drizzle-orm'
import { areas as areaContent, topics as topicContent } from '../../../content'
import { lessonId, stepId } from '../../../content/types'
import type { Db } from '../db/client'
import { areas, lessonSteps, lessons, topics } from '../db/schema'

/**
 * Copia el contenido de la carpeta content/ a la base de datos.
 * Es idempotente: se puede correr cada vez que cambie el contenido.
 * El progreso de los usuarios se conserva (va ligado al id de la lección).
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
      }
      await tx.insert(topics).values(values).onConflictDoUpdate({ target: topics.slug, set: values })

      // Lecciones que se quitaron del contenido de este tema.
      const ids = t.lessons.map((l) => lessonId(t.slug, l.slug))
      await tx
        .delete(lessons)
        .where(ids.length ? and(eq(lessons.topicSlug, t.slug), notInArray(lessons.id, ids)) : eq(lessons.topicSlug, t.slug))

      for (const [li, l] of t.lessons.entries()) {
        const id = lessonId(t.slug, l.slug)
        const lv = {
          id,
          topicSlug: t.slug,
          sort: li,
          title: l.title,
          summary: l.summary,
          xp: l.xp ?? 10,
          minutes: l.minutes ?? 5,
        }
        await tx.insert(lessons).values(lv).onConflictDoUpdate({ target: lessons.id, set: lv })
        await tx.delete(lessonSteps).where(eq(lessonSteps.lessonId, id))
        if (l.steps.length) {
          await tx
            .insert(lessonSteps)
            .values(l.steps.map((s, si) => ({ id: stepId(id, si), lessonId: id, sort: si, kind: s.kind, data: s })))
        }
        lessonCount++
        stepCount += l.steps.length
      }
    }

    // Temas que se quitaron del contenido: se ocultan (no se borran, para no perder el progreso).
    const slugs = topicContent.map((t) => t.slug)
    if (slugs.length) await tx.update(topics).set({ published: false }).where(notInArray(topics.slug, slugs))
  })
  return { areas: areaContent.length, topics: topicContent.length, lessons: lessonCount, steps: stepCount }
}
