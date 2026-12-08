import { randomBytes } from 'node:crypto'
import { and, asc, desc, eq, gt, lt, max, sql } from 'drizzle-orm'
import { z } from 'zod'
import { cleanStep, stepDataSchema, stepProblems } from '@/lib/step-schema'
import type { StepData } from '@/lib/steps'
import { TOPIC_ICONS } from '@/lib/topic-icons'
import { lessonId as makeLessonId } from '../../../content/types'
import { getDb } from '../db/client'
import { areas, lessonAttempts, lessonSteps, lessons, media, topics } from '../db/schema'
import { HttpError } from '../errors'
import { findCodeLesson, isCodeTopic, writeCodeLesson } from '../seed/seed'

/**
 * Editor de contenido (solo administradores).
 * Todo lo que se guarda aquí queda marcado como source = 'editor' para que la recarga
 * del contenido del código (npm run db:setup / build) no lo pise.
 */

const slug = (label: string, maxLen: number) =>
  z
    .string()
    .trim()
    .toLowerCase()
    .regex(new RegExp(`^[a-z0-9][a-z0-9-]{1,${maxLen - 1}}$`), `${label}: usa de 2 a ${maxLen} letras minúsculas, números o guiones`)

export const topicSchema = z.object({
  areaSlug: z.string().min(1, 'Elige un área'),
  title: z.string().trim().min(2, 'Escribe un título').max(40, 'Máximo 40 caracteres'),
  tagline: z.string().trim().min(2, 'Escribe una frase corta').max(80, 'Máximo 80 caracteres'),
  description: z.string().trim().min(2, 'Escribe una descripción').max(400, 'Máximo 400 caracteres'),
  icon: z.string().refine((v) => v in TOPIC_ICONS, 'Elige un icono de la lista'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Usa un color como #0f766e'),
  published: z.boolean(),
})
export const newTopicSchema = topicSchema.extend({ slug: slug('Identificador', 30) })

export const lessonMetaSchema = z.object({
  title: z.string().trim().min(2, 'Escribe un título').max(60, 'Máximo 60 caracteres'),
  summary: z.string().trim().min(2, 'Escribe un resumen').max(200, 'Máximo 200 caracteres'),
  xp: z.number().int().min(5, 'Mínimo 5 XP').max(50, 'Máximo 50 XP'),
  minutes: z.number().int().min(1, 'Mínimo 1 minuto').max(30, 'Máximo 30 minutos'),
})
export const newLessonSchema = lessonMetaSchema.extend({ slug: slug('Identificador', 40) })
export const lessonPatchSchema = lessonMetaSchema.partial().extend({ published: z.boolean().optional() })

export const stepsSchema = z.object({
  steps: z
    .array(z.object({ id: z.string().max(120).optional(), data: stepDataSchema }))
    .max(40, 'Máximo 40 pasos por lección'),
})

// ─── Temas ───────────────────────────────────────────────────────────────────

export async function listTopicsAdmin() {
  const db = await getDb()
  const [rows, areaRows] = await Promise.all([
    db
      .select({
        slug: topics.slug,
        areaSlug: topics.areaSlug,
        title: topics.title,
        tagline: topics.tagline,
        icon: topics.icon,
        color: topics.color,
        published: topics.published,
        source: topics.source,
        lessons: sql<number>`(select count(*) from lessons l where l.topic_slug = ${topics.slug})`.mapWith(Number),
        drafts: sql<number>`(select count(*) from lessons l where l.topic_slug = ${topics.slug} and not l.published)`.mapWith(Number),
      })
      .from(topics)
      .orderBy(asc(topics.sort)),
    listAreas(),
  ])
  return { topics: rows, areas: areaRows }
}

export async function listAreas() {
  const db = await getDb()
  return db.select({ slug: areas.slug, title: areas.title }).from(areas).orderBy(asc(areas.sort))
}

export async function getTopicAdmin(slugValue: string) {
  const db = await getDb()
  const [topic] = await db.select().from(topics).where(eq(topics.slug, slugValue))
  if (!topic) return null
  const rows = await db
    .select({
      id: lessons.id,
      title: lessons.title,
      summary: lessons.summary,
      sort: lessons.sort,
      published: lessons.published,
      source: lessons.source,
      steps: sql<number>`(select count(*) from lesson_steps s where s.lesson_id = ${lessons.id})`.mapWith(Number),
    })
    .from(lessons)
    .where(eq(lessons.topicSlug, slugValue))
    .orderBy(asc(lessons.sort))
  return {
    topic,
    inCode: isCodeTopic(slugValue),
    lessons: rows.map((l) => ({ ...l, inCode: !!findCodeLesson(l.id) })),
  }
}

async function assertArea(areaSlug: string) {
  const db = await getDb()
  const [a] = await db.select({ slug: areas.slug }).from(areas).where(eq(areas.slug, areaSlug))
  if (!a) throw new HttpError(422, 'Esa área no existe', { areaSlug: 'Elige un área de la lista' })
}

export async function createTopic(input: z.infer<typeof newTopicSchema>) {
  await assertArea(input.areaSlug)
  const db = await getDb()
  const [exists] = await db.select({ slug: topics.slug }).from(topics).where(eq(topics.slug, input.slug))
  if (exists) throw new HttpError(409, 'Ya hay un tema con ese identificador', { slug: 'Ya está en uso' })
  const [{ next } = { next: 0 }] = await db.select({ next: sql<number>`coalesce(max(${topics.sort}) + 1, 0)`.mapWith(Number) }).from(topics)
  await db.insert(topics).values({ ...input, sort: next, source: 'editor', updatedAt: new Date() })
  return { slug: input.slug }
}

export async function updateTopic(slugValue: string, input: z.infer<typeof topicSchema>) {
  await assertArea(input.areaSlug)
  const db = await getDb()
  const [row] = await db
    .update(topics)
    .set({ ...input, source: 'editor', updatedAt: new Date() })
    .where(eq(topics.slug, slugValue))
    .returning({ slug: topics.slug })
  if (!row) throw new HttpError(404, 'Tema no encontrado')
  return row
}

async function touchTopic(tx: Pick<Awaited<ReturnType<typeof getDb>>, 'update'>, slugValue: string) {
  // El orden de sus lecciones ahora lo decide el editor.
  await tx.update(topics).set({ source: 'editor', updatedAt: new Date() }).where(eq(topics.slug, slugValue))
}

// ─── Lecciones ───────────────────────────────────────────────────────────────

export async function createLesson(topicSlug: string, input: z.infer<typeof newLessonSchema>) {
  const db = await getDb()
  const [topic] = await db.select({ slug: topics.slug }).from(topics).where(eq(topics.slug, topicSlug))
  if (!topic) throw new HttpError(404, 'Tema no encontrado')
  const id = makeLessonId(topicSlug, input.slug)
  const [exists] = await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.id, id))
  if (exists) throw new HttpError(409, 'Ya hay una lección con ese identificador en este tema', { slug: 'Ya está en uso' })
  await db.transaction(async (tx) => {
    const [m] = await tx.select({ m: max(lessons.sort) }).from(lessons).where(eq(lessons.topicSlug, topicSlug))
    await tx.insert(lessons).values({
      id,
      topicSlug,
      sort: (m?.m ?? -1) + 1,
      title: input.title,
      summary: input.summary,
      xp: input.xp,
      minutes: input.minutes,
      published: false,
      source: 'editor',
    })
    await touchTopic(tx, topicSlug)
  })
  return { id }
}

export async function getLessonAdmin(id: string) {
  const db = await getDb()
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, id))
  if (!lesson) return null
  const [topic] = await db
    .select({ slug: topics.slug, title: topics.title, color: topics.color })
    .from(topics)
    .where(eq(topics.slug, lesson.topicSlug))
  const steps = await db
    .select({ id: lessonSteps.id, data: lessonSteps.data })
    .from(lessonSteps)
    .where(eq(lessonSteps.lessonId, id))
    .orderBy(asc(lessonSteps.sort))
  return {
    lesson,
    topic: topic!,
    steps: steps.map((s) => ({ id: s.id, data: s.data as StepData })),
    inCode: !!findCodeLesson(id),
  }
}

async function assertPublishable(id: string) {
  const db = await getDb()
  const steps = await db.select({ data: lessonSteps.data }).from(lessonSteps).where(eq(lessonSteps.lessonId, id))
  if (!steps.some((s) => (s.data as StepData).kind !== 'concept'))
    throw new HttpError(422, 'Para publicar, la lección necesita al menos un ejercicio')
  const broken = steps.findIndex((s) => stepProblems(s.data as StepData).length > 0)
  if (broken >= 0) throw new HttpError(422, `El paso ${broken + 1} tiene errores: corrígelo antes de publicar`)
}

export async function updateLesson(id: string, input: z.infer<typeof lessonPatchSchema>) {
  const db = await getDb()
  if (input.published) await assertPublishable(id)
  const [row] = await db
    .update(lessons)
    .set({ ...input, source: 'editor', updatedAt: new Date() })
    .where(eq(lessons.id, id))
    .returning({ id: lessons.id, published: lessons.published })
  if (!row) throw new HttpError(404, 'Lección no encontrada')
  return row
}

/** Sube o baja una lección dentro de su tema (intercambia su lugar con la vecina). */
export async function moveLesson(id: string, direction: 'up' | 'down') {
  const db = await getDb()
  return db.transaction(async (tx) => {
    const [lesson] = await tx.select({ topicSlug: lessons.topicSlug, sort: lessons.sort }).from(lessons).where(eq(lessons.id, id))
    if (!lesson) throw new HttpError(404, 'Lección no encontrada')
    const [neighbor] = await tx
      .select({ id: lessons.id, sort: lessons.sort })
      .from(lessons)
      .where(
        and(
          eq(lessons.topicSlug, lesson.topicSlug),
          direction === 'up' ? lt(lessons.sort, lesson.sort) : gt(lessons.sort, lesson.sort),
        ),
      )
      .orderBy(direction === 'up' ? desc(lessons.sort) : asc(lessons.sort))
      .limit(1)
    if (!neighbor) return { moved: false }
    await tx.update(lessons).set({ sort: neighbor.sort }).where(eq(lessons.id, id))
    await tx.update(lessons).set({ sort: lesson.sort }).where(eq(lessons.id, neighbor.id))
    await touchTopic(tx, lesson.topicSlug)
    return { moved: true }
  })
}

/**
 * Borra una lección creada en el editor. Si alguien ya la practicó no se borra
 * (se perdería su XP): en ese caso se puede dejar como borrador.
 */
export async function deleteLesson(id: string) {
  if (findCodeLesson(id)) throw new HttpError(400, 'Esta lección viene del código: puedes ocultarla como borrador, pero no borrarla.')
  const db = await getDb()
  const [used] = await db.select({ id: lessonAttempts.id }).from(lessonAttempts).where(eq(lessonAttempts.lessonId, id)).limit(1)
  if (used) throw new HttpError(409, 'Alguien ya practicó esta lección: déjala como borrador en lugar de borrarla.')
  const [row] = await db.delete(lessons).where(eq(lessons.id, id)).returning({ id: lessons.id })
  if (!row) throw new HttpError(404, 'Lección no encontrada')
}

/**
 * Reemplaza los pasos de una lección. Los pasos que ya existían conservan su id
 * (así no se pierde el repaso de quienes los practicaron); los nuevos reciben uno nuevo.
 */
export async function saveSteps(id: string, input: z.infer<typeof stepsSchema>) {
  const db = await getDb()
  const [lesson] = await db.select({ published: lessons.published }).from(lessons).where(eq(lessons.id, id))
  if (!lesson) throw new HttpError(404, 'Lección no encontrada')

  const problems = input.steps.flatMap((s, i) => stepProblems(s.data as StepData).map((p) => `Paso ${i + 1}: ${p}`))
  if (problems.length) throw new HttpError(422, problems[0]!, { steps: problems.join('\n') })
  if (lesson.published && !input.steps.some((s) => s.data.kind !== 'concept'))
    throw new HttpError(422, 'Una lección publicada necesita al menos un ejercicio')

  const seen = new Set<string>()
  const rows = input.steps.map((s, i) => {
    const keep = s.id && s.id.startsWith(`${id}#`) && !seen.has(s.id) ? s.id : null
    const stepIdValue = keep ?? `${id}#e${randomBytes(5).toString('hex')}`
    seen.add(stepIdValue)
    return { id: stepIdValue, lessonId: id, sort: i, kind: s.data.kind, data: cleanStep(s.data as StepData) }
  })
  await db.transaction(async (tx) => {
    await tx.delete(lessonSteps).where(eq(lessonSteps.lessonId, id))
    if (rows.length) await tx.insert(lessonSteps).values(rows)
    await tx.update(lessons).set({ source: 'editor', updatedAt: new Date() }).where(eq(lessons.id, id))
  })
  return { steps: rows.map((r) => ({ id: r.id, data: r.data as StepData })) }
}

/** Vuelve a la versión del código de una lección (deshace lo editado), en el mismo lugar del tema. */
export async function restoreLesson(id: string) {
  const code = findCodeLesson(id)
  if (!code) throw new HttpError(400, 'Esta lección no existe en el código: no hay versión para restaurar.')
  const db = await getDb()
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ sort: lessons.sort, topicSlug: lessons.topicSlug }).from(lessons).where(eq(lessons.id, id))
    if (!row) throw new HttpError(404, 'Lección no encontrada')
    await writeCodeLesson(tx, row.topicSlug, code.lesson, row.sort)
  })
}

// ─── Imágenes ────────────────────────────────────────────────────────────────

export const MEDIA_MAX_BYTES = 1024 * 1024
const MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'] as const

/** Reconoce el tipo real del archivo por su contenido (no se confía en lo que diga el navegador). */
export function sniffImage(bytes: Uint8Array): (typeof MEDIA_TYPES)[number] | null {
  const b = bytes
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP')
    return 'image/webp'
  const head = new TextDecoder('utf-8', { fatal: false }).decode(b.slice(0, 2048)).replace(/^﻿/, '').trimStart()
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(head)) return 'image/svg+xml'
  return null
}

export async function uploadMedia(userId: string, bytes: Uint8Array, name: string) {
  if (bytes.length === 0) throw new HttpError(400, 'El archivo está vacío')
  if (bytes.length > MEDIA_MAX_BYTES) throw new HttpError(413, 'La imagen pesa más de 1 MB')
  const mime = sniffImage(bytes)
  if (!mime) throw new HttpError(415, 'Sube una imagen PNG, JPG, WebP o SVG')
  const cleanName = name.replace(/[^\w. -]+/g, '').trim().slice(0, 80) || 'imagen'
  const db = await getDb()
  const [row] = await db
    .insert(media)
    .values({ bytes: Buffer.from(bytes), mime, name: cleanName, size: bytes.length, uploadedBy: userId })
    .returning({ id: media.id, name: media.name, mime: media.mime, size: media.size, createdAt: media.createdAt })
  return { ...row!, src: `/api/media/${row!.id}` }
}

export async function listMedia() {
  const db = await getDb()
  const rows = await db
    .select({ id: media.id, name: media.name, mime: media.mime, size: media.size, createdAt: media.createdAt })
    .from(media)
    .orderBy(desc(media.createdAt))
    .limit(200)
  return rows.map((r) => ({ ...r, src: `/api/media/${r.id}` }))
}

/** Lecciones que usan una imagen (para no borrar una que está en uso). */
export async function mediaUsage(id: string) {
  const db = await getDb()
  const rows = await db
    .selectDistinct({ id: lessons.id, title: lessons.title })
    .from(lessonSteps)
    .innerJoin(lessons, eq(lessons.id, lessonSteps.lessonId))
    .where(sql`${lessonSteps.data}->'image'->>'src' = ${`/api/media/${id}`}`)
  return rows
}

export async function deleteMedia(id: string) {
  const used = await mediaUsage(id)
  if (used.length) throw new HttpError(409, `La usa la lección «${used[0]!.title}»: quítala de ahí antes de borrarla.`)
  const db = await getDb()
  const [row] = await db.delete(media).where(eq(media.id, id)).returning({ id: media.id })
  if (!row) throw new HttpError(404, 'Imagen no encontrada')
}

export async function getMedia(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null
  const db = await getDb()
  const [row] = await db.select({ bytes: media.bytes, mime: media.mime }).from(media).where(eq(media.id, id))
  return row ?? null
}
