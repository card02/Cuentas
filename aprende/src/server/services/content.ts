import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import type { ConceptStep, StepData } from '@/lib/steps'
import { getDb } from '../db/client'
import { areas, lessonAttempts, lessonProgress, lessonSteps, lessons, topics } from '../db/schema'
import { HttpError } from '../errors'

export type LessonStatus = 'completed' | 'current' | 'locked'

async function completedLessonIds(userId: string) {
  const db = await getDb()
  const rows = await db
    .select({ lessonId: lessonProgress.lessonId, bestAccuracy: lessonProgress.bestAccuracy })
    .from(lessonProgress)
    .where(eq(lessonProgress.userId, userId))
  return new Map(rows.map((r) => [r.lessonId, r.bestAccuracy]))
}

/** Estado de cada lección de un tema: se desbloquean en orden. */
export function lessonStatuses(lessonIds: string[], completed: Map<string, number> | Set<string>): LessonStatus[] {
  let currentAssigned = false
  return lessonIds.map((id) => {
    if (completed.has(id)) return 'completed'
    if (!currentAssigned) {
      currentAssigned = true
      return 'current'
    }
    return 'locked'
  })
}

/** Áreas con sus temas y el avance del usuario en cada uno. */
export async function getCatalog(userId: string) {
  const db = await getDb()
  const [areaRows, topicRows, lessonRows, done] = await Promise.all([
    db.select().from(areas).orderBy(asc(areas.sort)),
    db.select().from(topics).where(eq(topics.published, true)).orderBy(asc(topics.sort)),
    db
      .select({ id: lessons.id, topicSlug: lessons.topicSlug, sort: lessons.sort, title: lessons.title })
      .from(lessons)
      .where(eq(lessons.published, true))
      .orderBy(asc(lessons.topicSlug), asc(lessons.sort)),
    completedLessonIds(userId),
  ])
  const byTopic = new Map<string, typeof lessonRows>()
  for (const l of lessonRows) byTopic.set(l.topicSlug, [...(byTopic.get(l.topicSlug) ?? []), l])

  // Un tema sin lecciones publicadas (p. ej. recién creado en el editor) todavía no se muestra.
  const topicsWithProgress = topicRows.filter((t) => byTopic.has(t.slug)).map((t) => {
    const ls = byTopic.get(t.slug) ?? []
    const completedCount = ls.filter((l) => done.has(l.id)).length
    const next = ls.find((l) => !done.has(l.id)) ?? null
    return {
      ...t,
      lessonCount: ls.length,
      completedCount,
      pct: ls.length ? Math.round((completedCount / ls.length) * 100) : 0,
      nextLesson: next ? { id: next.id, title: next.title } : null,
    }
  })

  return areaRows
    .map((a) => ({ ...a, topics: topicsWithProgress.filter((t) => t.areaSlug === a.slug) }))
    .filter((a) => a.topics.length > 0)
}

/** Lección recomendada para seguir: la siguiente del último tema practicado, o la primera pendiente. */
export async function getContinueLesson(userId: string) {
  const db = await getDb()
  const catalog = await getCatalog(userId)
  const all = catalog.flatMap((a) => a.topics)
  const [last] = await db
    .select({ topicSlug: lessons.topicSlug })
    .from(lessonAttempts)
    .innerJoin(lessons, eq(lessons.id, lessonAttempts.lessonId))
    .where(eq(lessonAttempts.userId, userId))
    .orderBy(sql`${lessonAttempts.createdAt} desc`)
    .limit(1)
  const preferred = last ? all.find((t) => t.slug === last.topicSlug && t.nextLesson) : undefined
  const topic = preferred ?? all.find((t) => t.nextLesson)
  if (!topic?.nextLesson) return null
  return { topic, lesson: topic.nextLesson }
}

export async function getTopicPath(slug: string, userId: string) {
  const db = await getDb()
  const [topic] = await db.select().from(topics).where(and(eq(topics.slug, slug), eq(topics.published, true)))
  if (!topic) return null
  const [lessonRows, done, stepCounts] = await Promise.all([
    db
      .select()
      .from(lessons)
      .where(and(eq(lessons.topicSlug, slug), eq(lessons.published, true)))
      .orderBy(asc(lessons.sort)),
    completedLessonIds(userId),
    db
      .select({ lessonId: lessonSteps.lessonId, exercises: sql<number>`count(*) filter (where ${lessonSteps.kind} <> 'concept')`.mapWith(Number) })
      .from(lessonSteps)
      .innerJoin(lessons, eq(lessons.id, lessonSteps.lessonId))
      .where(eq(lessons.topicSlug, slug))
      .groupBy(lessonSteps.lessonId),
  ])
  const counts = new Map(stepCounts.map((c) => [c.lessonId, c.exercises]))
  const statuses = lessonStatuses(
    lessonRows.map((l) => l.id),
    done,
  )
  return {
    topic,
    lessons: lessonRows.map((l, i) => ({
      ...l,
      status: statuses[i]!,
      bestAccuracy: done.get(l.id) ?? null,
      exercises: counts.get(l.id) ?? 0,
    })),
  }
}

export type PlayableStep = { id: string; kind: StepData['kind']; data: StepData }

export async function getLessonForPlay(lessonId: string, userId: string) {
  const db = await getDb()
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, lessonId))
  if (!lesson?.published) return null
  const path = await getTopicPath(lesson.topicSlug, userId)
  if (!path) return null
  const idx = path.lessons.findIndex((l) => l.id === lessonId)
  const status = path.lessons[idx]?.status
  if (status === 'locked') throw new HttpError(403, 'Primero termina las lecciones anteriores de este tema')
  const steps = await db
    .select({ id: lessonSteps.id, kind: lessonSteps.kind, data: lessonSteps.data })
    .from(lessonSteps)
    .where(eq(lessonSteps.lessonId, lessonId))
    .orderBy(asc(lessonSteps.sort))
  return {
    lesson,
    topic: path.topic,
    position: idx + 1,
    totalInTopic: path.lessons.length,
    status: status!,
    steps: steps as PlayableStep[],
  }
}

/** Todas las tarjetas de concepto, para el glosario. */
export async function getGlossary() {
  const db = await getDb()
  const rows = await db
    .select({
      id: lessonSteps.id,
      data: lessonSteps.data,
      lessonId: lessons.id,
      lessonTitle: lessons.title,
      topicSlug: topics.slug,
      topicTitle: topics.title,
      topicColor: topics.color,
      topicIcon: topics.icon,
    })
    .from(lessonSteps)
    .innerJoin(lessons, eq(lessons.id, lessonSteps.lessonId))
    .innerJoin(topics, eq(topics.slug, lessons.topicSlug))
    .where(and(eq(lessonSteps.kind, 'concept'), eq(lessons.published, true), eq(topics.published, true)))
    .orderBy(asc(topics.sort), asc(lessons.sort), asc(lessonSteps.sort))
  return rows.map((r) => ({ ...r, data: r.data as ConceptStep }))
}

export async function lessonsExist(ids: string[]) {
  if (!ids.length) return new Set<string>()
  const db = await getDb()
  const rows = await db.select({ id: lessons.id }).from(lessons).where(inArray(lessons.id, ids))
  return new Set(rows.map((r) => r.id))
}

/**
 * Un tema completo para usarlo sin conexión: todas sus lecciones publicadas con sus pasos
 * y el estado de cada una (la app respeta el orden de desbloqueo también sin internet).
 */
export async function getTopicForOffline(slug: string, userId: string) {
  const path = await getTopicPath(slug, userId)
  if (!path) return null
  const db = await getDb()
  const ids = path.lessons.map((l) => l.id)
  const steps = ids.length
    ? await db
        .select({ id: lessonSteps.id, lessonId: lessonSteps.lessonId, data: lessonSteps.data })
        .from(lessonSteps)
        .where(inArray(lessonSteps.lessonId, ids))
        .orderBy(asc(lessonSteps.lessonId), asc(lessonSteps.sort))
    : []
  const byLesson = new Map<string, { id: string; data: StepData }[]>()
  for (const s of steps) byLesson.set(s.lessonId, [...(byLesson.get(s.lessonId) ?? []), { id: s.id, data: s.data as StepData }])
  const { topic } = path
  return {
    topic: { slug: topic.slug, title: topic.title, tagline: topic.tagline, icon: topic.icon, color: topic.color },
    lessons: path.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      summary: l.summary,
      xp: l.xp,
      minutes: l.minutes,
      status: l.status,
      steps: byLesson.get(l.id) ?? [],
    })),
  }
}

export type OfflineTopic = NonNullable<Awaited<ReturnType<typeof getTopicForOffline>>>
