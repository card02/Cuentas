import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { migrateDatabase, openDatabase, setDbForTests } from '@/server/db/client'
import { seedContent } from '@/server/seed/seed'
import { authenticate, changePassword, getAvatar, registerUser, removeAvatar, setAvatar, updateProfile } from '@/server/services/users'
import { getCatalog, getContinueLesson, getLessonForPlay, getTopicPath } from '@/server/services/content'
import { completeLesson, getStats } from '@/server/services/progress'
import { createSession, deleteSession, validateSessionToken } from '@/server/auth/sessions'
import { HttpError } from '@/server/errors'
import { isExercise, type ExerciseStep, type StepData } from '@/lib/steps'
import { topics } from '@content/index'

let handle: Awaited<ReturnType<typeof openDatabase>>

beforeAll(async () => {
  handle = await openDatabase('memory://')
  await migrateDatabase(handle)
  await seedContent(handle.db)
  await seedContent(handle.db) // idempotente
  setDbForTests(handle)
})
afterAll(async () => handle?.close())

/** Respuestas correctas para todos los ejercicios de una lección. */
function perfectAnswers(steps: { id: string; data: StepData }[]) {
  const answers: Record<string, unknown> = {}
  for (const s of steps) {
    if (!isExercise(s.data)) continue
    const d = s.data as ExerciseStep
    answers[s.id] =
      d.kind === 'choice' ? d.answer : d.kind === 'truefalse' ? d.answer : d.kind === 'fill' ? d.answers : d.kind === 'order' ? d.items : { mistakes: 0 }
  }
  return answers
}

describe('usuarios y sesiones', () => {
  it('registra, evita duplicados e inicia sesión con correo o usuario', async () => {
    const u = await registerUser({ displayName: 'Ana', username: 'ana', email: 'ana@example.com', password: 'secreto123' })
    expect(u.username).toBe('ana')
    expect(u).not.toHaveProperty('passwordHash')
    await expect(
      registerUser({ displayName: 'Otra', username: 'ANA', email: 'otra@example.com', password: 'secreto123' }),
    ).rejects.toMatchObject({ status: 409, fields: { username: expect.any(String) } })
    await expect(
      registerUser({ displayName: 'Otra', username: 'otra', email: 'ANA@example.com', password: 'secreto123' }),
    ).rejects.toBeInstanceOf(HttpError)

    expect(await authenticate('ana@example.com', 'secreto123')).toBe(u.id)
    expect(await authenticate('ANA', 'secreto123')).toBe(u.id)
    await expect(authenticate('ana', 'incorrecta')).rejects.toMatchObject({ status: 401 })
    await expect(authenticate('nadie', 'secreto123')).rejects.toMatchObject({ status: 401 })
  })

  it('crea, valida y elimina sesiones', async () => {
    const id = await authenticate('ana', 'secreto123')
    const { token } = await createSession(id, 'vitest')
    const s = await validateSessionToken(token)
    expect(s?.user.id).toBe(id)
    expect(await validateSessionToken('token-falso')).toBeNull()
    await deleteSession(token)
    expect(await validateSessionToken(token)).toBeNull()
  })

  it('actualiza perfil y contraseña', async () => {
    const id = await authenticate('ana', 'secreto123')
    await registerUser({ displayName: 'Beto', username: 'beto', email: 'beto@example.com', password: 'secreto123' })
    await expect(updateProfile(id, { username: 'beto' })).rejects.toMatchObject({ status: 409 })
    const u = await updateProfile(id, { displayName: 'Ana López', bio: 'Analista de datos', dailyGoalXp: 50 })
    expect(u.displayName).toBe('Ana López')
    expect(u.dailyGoalXp).toBe(50)
    await expect(changePassword(id, 'mala', 'nuevaClave123')).rejects.toMatchObject({ status: 400 })
    await changePassword(id, 'secreto123', 'nuevaClave123')
    expect(await authenticate('ana', 'nuevaClave123')).toBe(id)
  })

  it('guarda la foto solo si es una imagen real', async () => {
    const id = await authenticate('ana', 'nuevaClave123')
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
    await expect(setAvatar(id, new TextEncoder().encode('<svg onload=alert(1)>'))).rejects.toMatchObject({ status: 415 })
    await setAvatar(id, png)
    const a = await getAvatar(id)
    expect(a?.mime).toBe('image/png')
    expect(Array.from(a!.bytes)).toEqual(Array.from(png))
    await removeAvatar(id)
    expect(await getAvatar(id)).toBeNull()
  })
})

describe('contenido y progreso', () => {
  it('lista el catálogo con todos los temas del contenido', async () => {
    const id = await authenticate('beto', 'secreto123')
    const catalog = await getCatalog(id)
    const slugs = catalog.flatMap((a) => a.topics.map((t) => t.slug))
    expect(slugs).toEqual(topics.map((t) => t.slug))
    expect(catalog[0]!.topics[0]!.completedCount).toBe(0)
  })

  it('desbloquea lecciones en orden y otorga XP al terminar', async () => {
    const user = { id: await authenticate('beto', 'secreto123'), timezone: 'America/Guatemala', dailyGoalXp: 20 }
    const topic = topics[0]!
    const path = (await getTopicPath(topic.slug, user.id))!
    expect(path.lessons.map((l) => l.status)).toEqual(['current', ...Array(path.lessons.length - 1).fill('locked')])

    const second = path.lessons[1]!.id
    await expect(getLessonForPlay(second, user.id)).rejects.toMatchObject({ status: 403 })
    await expect(completeLesson(user, second, { answers: {}, durationSec: 10 })).rejects.toMatchObject({ status: 403 })

    const first = (await getLessonForPlay(path.lessons[0]!.id, user.id))!
    const result = await completeLesson(user, first.lesson.id, { answers: perfectAnswers(first.steps), durationSec: 90 })
    expect(result.accuracy).toBe(100)
    expect(result.xp).toBe(first.lesson.xp + 5)
    expect(result.firstTime).toBe(true)
    expect(result.streakExtended).toBe(true)
    expect(result.stats.streak.current).toBe(1)
    expect(result.stats.lessonsCompleted).toBe(1)
    expect(result.nextLesson?.id).toBe(second)

    const after = (await getTopicPath(topic.slug, user.id))!
    expect(after.lessons[0]!.status).toBe('completed')
    expect(after.lessons[1]!.status).toBe('current')

    // Repetir con todo mal: da menos XP y no reduce la mejor precisión.
    const again = await completeLesson(user, first.lesson.id, { answers: {}, durationSec: 30 })
    expect(again.accuracy).toBe(0)
    expect(again.xp).toBe(Math.round(first.lesson.xp * 0.5))
    expect(again.firstTime).toBe(false)
    const stats = await getStats(user.id, user)
    expect(stats.totalXp).toBe(result.xp + again.xp)
    expect(stats.lessonsCompleted).toBe(1)
    expect((await getTopicPath(topic.slug, user.id))!.lessons[0]!.bestAccuracy).toBe(100)

    const cont = await getContinueLesson(user.id)
    expect(cont?.lesson.id).toBe(second)
  })
})
