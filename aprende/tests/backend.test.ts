import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { migrateDatabase, openDatabase, setDbForTests } from '@/server/db/client'
import { seedContent } from '@/server/seed/seed'
import {
  authenticate,
  changePassword,
  getAccountSecurity,
  getAvatar,
  getUser,
  isAdmin,
  registerUser,
  removeAvatar,
  setAvatar,
  setRole,
  updateProfile,
} from '@/server/services/users'
import { requestPasswordReset, resetPassword } from '@/server/services/password-reset'
import { profileFromIdToken, signInWithGoogle, unlinkGoogle } from '@/server/auth/google'
import { sentEmails } from '@/server/email'
import {
  type PushSender,
  countSubscriptions,
  localHour,
  reminderMessage,
  removeSubscription,
  saveSubscription,
  sendDueReminders,
  sendTestNotification,
  setReminderHour,
} from '@/server/services/reminders'
import { isPushEndpoint } from '@/lib/validation'
import { offlineStatuses } from '@/lib/offline-store'
import {
  createLesson,
  createTopic,
  deleteLesson,
  deleteMedia,
  getLessonAdmin,
  getMedia,
  getTopicAdmin,
  listMedia,
  moveLesson,
  restoreLesson,
  saveSteps,
  sniffImage,
  updateLesson,
  uploadMedia,
} from '@/server/services/admin'
import { getCatalog, getContinueLesson, getLessonForPlay, getTopicForOffline, getTopicPath } from '@/server/services/content'
import { completeLesson, getStats, practicedAt } from '@/server/services/progress'
import { listAchievements } from '@/server/services/achievements'
import { completeReview, getReviewSession, getReviewSummary } from '@/server/services/review'
import { getLabProgress, solveChallenge } from '@/server/services/lab'
import { LAB_CHALLENGES } from '@content/lab/challenges'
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

describe('fase 2: logros, repaso y laboratorio', () => {
  async function newUser(username: string) {
    await registerUser({ displayName: username, username, email: `${username}@example.com`, password: 'secreto123' })
    return { id: await authenticate(username, 'secreto123'), timezone: 'America/Guatemala', dailyGoalXp: 20 }
  }

  it('desbloquea logros al completar una lección perfecta, una sola vez', async () => {
    const user = await newUser('carla')
    const path = (await getTopicPath(topics[0]!.slug, user.id))!
    const first = (await getLessonForPlay(path.lessons[0]!.id, user.id))!
    const r = await completeLesson(user, first.lesson.id, { answers: perfectAnswers(first.steps), durationSec: 60 })
    expect(r.newAchievements.map((a) => a.id)).toEqual(expect.arrayContaining(['primer-paso', 'sin-errores']))
    const again = await completeLesson(user, first.lesson.id, { answers: perfectAnswers(first.steps), durationSec: 60 })
    expect(again.newAchievements.map((a) => a.id)).not.toContain('primer-paso')
    const list = await listAchievements(user)
    expect(list.find((a) => a.id === 'primer-paso')?.unlockedAt).toBeTruthy()
    expect(list.find((a) => a.id === 'racha-7')).toMatchObject({ unlockedAt: null, current: 1, goal: 7 })
  })

  it('programa los ejercicios fallados para repaso y los califica en el servidor', async () => {
    const user = await newUser('dani')
    const path = (await getTopicPath(topics[1]!.slug, user.id))!
    const lesson = (await getLessonForPlay(path.lessons[0]!.id, user.id))!
    const answers = perfectAnswers(lesson.steps)
    const exercises = lesson.steps.filter((s) => isExercise(s.data))
    const failed = exercises[0]!
    delete answers[failed.id] // sin respuesta = incorrecta
    await completeLesson(user, lesson.lesson.id, { answers, durationSec: 60 })

    const summary = await getReviewSummary(user.id)
    expect(summary).toMatchObject({ total: exercises.length, due: 1, mistakes: 1 })
    const session = await getReviewSession(user.id)
    expect(session.mode).toBe('due')
    expect(session.steps.map((s) => s.id)).toEqual([failed.id])
    expect(session.steps[0]!.topic.slug).toBe(topics[1]!.slug)

    // Responder bien en el repaso lo saca de los pendientes y da XP.
    const done = await completeReview(user, { answers: perfectAnswers(session.steps), durationSec: 20 })
    expect(done).toMatchObject({ kind: 'review', correct: 1, total: 1, xp: 1 })
    expect(done.newAchievements.map((a) => a.id)).toContain('repaso-1')
    expect((await getReviewSummary(user.id)).due).toBe(0)
    expect((await getReviewSession(user.id)).steps).toEqual([])
    // Practicar de todos modos toma los que hace más tiempo no se ven.
    expect((await getReviewSession(user.id, { extra: true })).steps.length).toBeGreaterThan(0)

    // No se puede calificar un ejercicio que nunca se vio.
    await expect(completeReview(user, { answers: { 'otro.tema#1': 0 }, durationSec: 5 })).rejects.toMatchObject({ status: 400 })
  })

  it('da XP del laboratorio una sola vez por reto y cuenta para la racha', async () => {
    const user = await newUser('eli')
    await expect(solveChallenge(user, 'no-existe', { query: 'select 1', attempts: 1 })).rejects.toMatchObject({ status: 404 })
    const r = await solveChallenge(user, LAB_CHALLENGES[0]!.id, { query: LAB_CHALLENGES[0]!.solution, attempts: 2 })
    expect(r).toMatchObject({ kind: 'lab', firstTime: true, xp: LAB_CHALLENGES[0]!.xp, solvedCount: 1 })
    expect(r.streakExtended).toBe(true)
    expect(r.newAchievements.map((a) => a.id)).toContain('sql-1')
    const again = await solveChallenge(user, LAB_CHALLENGES[0]!.id, { query: 'SELECT nombre, ciudad FROM clientes', attempts: 1 })
    expect(again).toMatchObject({ firstTime: false, xp: 0, solvedCount: 1 })
    const stats = await getStats(user.id, user)
    expect(stats.totalXp).toBe(LAB_CHALLENGES[0]!.xp)
    expect(stats.today.xp).toBe(LAB_CHALLENGES[0]!.xp)
    expect((await getLabProgress(user.id)).solved).toHaveProperty(LAB_CHALLENGES[0]!.id)
  })
})

describe('fase 3: recuperar contraseña y Google', () => {
  const origin = 'https://aprende.example'
  const linkFrom = (to: string) => {
    const mail = [...sentEmails].reverse().find((m) => m.to === to)
    const token = mail?.text.match(/restablecer\?token=([\w-]+)/)?.[1]
    if (!token) throw new Error(`sin enlace para ${to}`)
    return token
  }

  beforeAll(() => {
    process.env.EMAIL_OUTBOX_DIR = mkdtempSync(path.join(tmpdir(), 'aprende-correo-'))
  })

  it('envía un enlace de un solo uso que cambia la contraseña y cierra las sesiones', async () => {
    const u = await registerUser({ displayName: 'Fer', username: 'fer', email: 'fer@example.com', password: 'secreto123' })
    const { token: session } = await createSession(u.id, 'vitest')
    const before = sentEmails.length
    await requestPasswordReset('nadie@example.com', origin) // no revela si existe
    expect(sentEmails.length).toBe(before)

    await requestPasswordReset('FER@example.com', origin)
    const mail = sentEmails.at(-1)!
    expect(mail.text).toContain(`${origin}/restablecer?token=`)
    expect(mail.html).toContain('Elegir nueva contraseña')
    await requestPasswordReset('fer@example.com', origin) // se ignora: menos de 60 s
    expect(sentEmails.length).toBe(before + 1)

    const token = mail.text.match(/restablecer\?token=([\w-]+)/)![1]!
    await expect(resetPassword('token-inventado-de-prueba-123', 'otraClave123')).rejects.toMatchObject({ status: 400 })
    expect(await resetPassword(token, 'otraClave123')).toBe(u.id)
    await expect(resetPassword(token, 'terceraClave1')).rejects.toMatchObject({ status: 400 }) // ya se usó
    expect(await authenticate('fer', 'otraClave123')).toBe(u.id)
    expect(await validateSessionToken(session)).toBeNull()
    expect((await getUser(u.id)).emailVerifiedAt).toBeInstanceOf(Date)
  })

  it('un enlace pedido antes de cambiar el correo deja de servir', async () => {
    const u = await registerUser({ displayName: 'Gil', username: 'gil', email: 'gil@example.com', password: 'secreto123' })
    await requestPasswordReset('gil@example.com', origin)
    const token = linkFrom('gil@example.com')
    await updateProfile(u.id, { email: 'gil.nuevo@example.com' })
    await expect(resetPassword(token, 'otraClave123')).rejects.toMatchObject({ status: 400 })
    expect((await getUser(u.id)).emailVerifiedAt).toBeNull()
  })

  it('valida el id_token de Google', () => {
    const tok = (claims: Record<string, unknown>) =>
      `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.firma`
    const ok = { iss: 'https://accounts.google.com', aud: 'cliente', exp: Date.now() / 1000 + 60, sub: '123', email: 'Ivo@Example.com', email_verified: true, name: 'Ivo' }
    expect(profileFromIdToken(tok(ok), 'cliente')).toEqual({ sub: '123', email: 'ivo@example.com', name: 'Ivo' })
    expect(() => profileFromIdToken(tok({ ...ok, aud: 'otro' }), 'cliente')).toThrow()
    expect(() => profileFromIdToken(tok({ ...ok, iss: 'https://malo.example' }), 'cliente')).toThrow()
    expect(() => profileFromIdToken(tok({ ...ok, exp: Date.now() / 1000 - 10 }), 'cliente')).toThrow()
    expect(() => profileFromIdToken(tok({ ...ok, email_verified: false }), 'cliente')).toThrow()
    expect(() => profileFromIdToken('basura', 'cliente')).toThrow()
  })

  it('crea cuentas sin contraseña y solo vincula correos comprobados', async () => {
    // Cuenta nueva desde Google: sin contraseña, con usuario libre y correo comprobado.
    const nuevo = await signInWithGoogle({ sub: 'g-1', email: 'ana@example.com', name: 'Otra Ana' }).catch((e) => e)
    expect(nuevo).toMatchObject({ status: 409, message: 'vincular-desde-perfil' }) // "ana" no comprobó su correo

    const created = await signInWithGoogle({ sub: 'g-2', email: 'hugo.perez@example.com', name: 'Hugo' }, { timezone: 'America/Mexico_City' })
    expect(created.created).toBe(true)
    const hugo = await getUser(created.userId)
    expect(hugo).toMatchObject({ username: 'hugo.perez', timezone: 'America/Mexico_City' })
    expect(hugo.emailVerifiedAt).toBeInstanceOf(Date)
    expect(await getAccountSecurity(created.userId)).toEqual({ hasPassword: false, google: true })
    await expect(authenticate('hugo.perez', '')).rejects.toMatchObject({ status: 401 })
    expect(await signInWithGoogle({ sub: 'g-2', email: 'hugo.perez@example.com', name: 'Hugo' })).toEqual({ userId: created.userId, created: false })

    // Sin contraseña no puede desconectar Google; puede crearla sin la actual.
    await expect(unlinkGoogle(created.userId)).rejects.toMatchObject({ status: 400 })
    await changePassword(created.userId, undefined, 'claveHugo123')
    await expect(changePassword(created.userId, undefined, 'otraClave123')).rejects.toMatchObject({ status: 400 })
    expect(await authenticate('hugo.perez@example.com', 'claveHugo123')).toBe(created.userId)
    await unlinkGoogle(created.userId)
    expect(await getAccountSecurity(created.userId)).toEqual({ hasPassword: true, google: false })

    // Correo comprobado (fer restableció su contraseña): se vincula solo.
    const fer = await signInWithGoogle({ sub: 'g-3', email: 'fer@example.com', name: 'Fer' })
    expect(fer.created).toBe(false)
    expect(await authenticate('fer', 'otraClave123')).toBe(fer.userId)

    // Conectar desde el perfil: la cuenta de Google no puede estar en otro usuario ni repetirse.
    const ana = await authenticate('ana', 'nuevaClave123')
    await expect(signInWithGoogle({ sub: 'g-3', email: 'fer@example.com', name: 'Fer' }, { linkTo: ana })).rejects.toMatchObject({ message: 'google-en-otra-cuenta' })
    expect(await signInWithGoogle({ sub: 'g-4', email: 'ana.gmail@example.com', name: 'Ana' }, { linkTo: ana })).toEqual({ userId: ana, created: false })
    await expect(signInWithGoogle({ sub: 'g-5', email: 'ana2@example.com', name: 'Ana' }, { linkTo: ana })).rejects.toMatchObject({ message: 'ya-conectada' })
    expect((await getUser(ana)).emailVerifiedAt).toBeNull() // el correo de Google es otro
  })

  it('solo un script da el rol de administrador', async () => {
    expect(await setRole('nadie', 'admin')).toBeNull()
    expect(await setRole('FER@example.com', 'admin')).toMatchObject({ username: 'fer', role: 'admin' })
    const id = await authenticate('fer', 'otraClave123')
    expect(isAdmin(await getUser(id))).toBe(true)
    await setRole('fer', 'user')
    expect(isAdmin(await getUser(id))).toBe(false)
  })
})

describe('fase 3: editor de contenido', () => {
  const choice = (n: number): StepData => ({
    kind: 'choice',
    prompt: `Pregunta ${n}`,
    options: ['Sí', 'No'],
    answer: 0,
    explain: 'Porque sí.',
  })

  it('crea un tema y una lección en borrador que nadie ve hasta publicarla', async () => {
    const admin = await registerUser({ displayName: 'Ada', username: 'ada', email: 'ada@example.com', password: 'secreto123' })
    await expect(
      createTopic({ slug: 'excel', areaSlug: 'no-existe', title: 'Excel', tagline: 'Hojas', description: 'Fórmulas', icon: 'book', color: '#16a34a', published: true }),
    ).rejects.toMatchObject({ status: 422 })
    await createTopic({ slug: 'excel', areaSlug: 'datos', title: 'Excel', tagline: 'Hojas de cálculo', description: 'Fórmulas y tablas', icon: 'book', color: '#16a34a', published: true })
    await expect(
      createTopic({ slug: 'excel', areaSlug: 'datos', title: 'Excel', tagline: 'x', description: 'x', icon: 'book', color: '#16a34a', published: true }),
    ).rejects.toMatchObject({ status: 409 })

    const { id } = await createLesson('excel', { slug: 'formulas', title: 'Fórmulas', summary: 'SUMA y PROMEDIO', xp: 10, minutes: 5 })
    expect(id).toBe('excel.formulas')
    const user = { id: admin.id, timezone: 'America/Guatemala', dailyGoalXp: 20 }
    expect((await getTopicPath('excel', admin.id))!.lessons).toHaveLength(0) // borrador
    expect(await getLessonForPlay(id, admin.id)).toBeNull()

    // Sin ejercicios válidos no se publica.
    await expect(updateLesson(id, { published: true })).rejects.toMatchObject({ status: 422 })
    await expect(saveSteps(id, { steps: [{ data: { ...choice(1), answer: 5 } as StepData }] })).rejects.toMatchObject({ status: 422 })
    const saved = await saveSteps(id, {
      steps: [{ data: { kind: 'concept', title: 'La SUMA', body: 'Suma un rango.', tip: '' } }, { data: choice(1) }],
    })
    expect(saved.steps[0]!.data).not.toHaveProperty('tip') // se limpian los opcionales vacíos
    expect(saved.steps.every((s) => s.id.startsWith(`${id}#e`))).toBe(true)
    await updateLesson(id, { published: true })

    const play = (await getLessonForPlay(id, admin.id))!
    expect(play.steps).toHaveLength(2)
    const r = await completeLesson(user, id, { answers: { [saved.steps[1]!.id]: 0 }, durationSec: 30 })
    expect(r).toMatchObject({ correct: 1, total: 1 })
    expect((await getCatalog(admin.id)).flatMap((a) => a.topics).some((t) => t.slug === 'excel')).toBe(true)

    // Al editar, los pasos que ya existían conservan su id (no se pierde el repaso).
    const again = await saveSteps(id, { steps: [{ id: saved.steps[1]!.id, data: choice(2) }, { id: 'otra.leccion#1', data: choice(3) }] })
    expect(again.steps[0]!.id).toBe(saved.steps[1]!.id)
    expect(again.steps[1]!.id).not.toBe('otra.leccion#1')
    await expect(saveSteps(id, { steps: [{ data: { kind: 'concept', title: 'Solo', body: 'teoría' } }] })).rejects.toMatchObject({ status: 422 })

    // Ya practicada: no se puede borrar, solo ocultar.
    await expect(deleteLesson(id)).rejects.toMatchObject({ status: 409 })
    await updateLesson(id, { published: false })
    expect((await getTopicPath('excel', admin.id))!.lessons).toHaveLength(0)
  })

  it('reordena lecciones, restaura las del código y la recarga no pisa lo editado', async () => {
    const t = topics[0]!
    const [first, second] = t.lessons.map((l) => `${t.slug}.${l.slug}`)
    await moveLesson(second!, 'up')
    expect((await getTopicAdmin(t.slug))!.lessons.slice(0, 2).map((l) => l.id)).toEqual([second, first])
    expect(await moveLesson(second!, 'up')).toEqual({ moved: false })

    await updateLesson(first!, { title: 'Título editado' })
    await seedContent(handle.db)
    const after = (await getTopicAdmin(t.slug))!
    expect(after.topic.source).toBe('editor')
    expect(after.lessons.slice(0, 2).map((l) => l.id)).toEqual([second, first]) // orden del editor
    expect(after.lessons.find((l) => l.id === first)!.title).toBe('Título editado')

    await restoreLesson(first!)
    const restored = (await getLessonAdmin(first!))!
    expect(restored.lesson).toMatchObject({ title: t.lessons[0]!.title, source: 'code', sort: 1 })
    expect(restored.steps).toHaveLength(t.lessons[0]!.steps.length)
    await expect(deleteLesson(first!)).rejects.toMatchObject({ status: 400 })
    await expect(restoreLesson('excel.formulas')).rejects.toMatchObject({ status: 400 })
  })

  it('acepta solo imágenes reales y no borra las que se usan', async () => {
    const admin = await authenticate('ada', 'secreto123')
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
    const svg = new TextEncoder().encode('<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg"></svg>')
    expect(sniffImage(png)).toBe('image/png')
    expect(sniffImage(svg)).toBe('image/svg+xml')
    expect(sniffImage(new TextEncoder().encode('<html><svg></svg></html>'))).toBeNull()
    await expect(uploadMedia(admin, new TextEncoder().encode('hola'), 'x.png')).rejects.toMatchObject({ status: 415 })
    await expect(uploadMedia(admin, new Uint8Array(1024 * 1024 + 1).fill(0x89), 'grande.png')).rejects.toMatchObject({ status: 413 })

    const img = await uploadMedia(admin, svg, 'diagrama<script>.svg')
    expect(img).toMatchObject({ mime: 'image/svg+xml', name: 'diagramascript.svg', src: `/api/media/${img.id}` })
    expect((await getMedia(img.id))!.mime).toBe('image/svg+xml')
    expect(await getMedia('../../etc')).toBeNull()

    await saveSteps('excel.formulas', {
      steps: [{ data: { kind: 'concept', title: 'Con imagen', body: 'Mira', image: { src: img.src, alt: 'Diagrama' } } }, { data: choice(4) }],
    })
    await expect(deleteMedia(img.id)).rejects.toMatchObject({ status: 409 })
    await expect(
      saveSteps('excel.formulas', { steps: [{ data: { kind: 'concept', title: 'x', body: 'y', image: { src: 'https://otro.sitio/a.png', alt: 'a' } } }] }),
    ).rejects.toMatchObject({ status: 422 })
    await saveSteps('excel.formulas', { steps: [{ data: choice(5) }] })
    await deleteMedia(img.id)
    expect(await listMedia()).toHaveLength(0)
  })
})

describe('fase 3: recordatorios push', () => {
  const sub = (n: string) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, keys: { p256dh: 'clave', auth: 'auth' } })

  it('solo acepta servicios de notificaciones reales', async () => {
    expect(isPushEndpoint('https://fcm.googleapis.com/fcm/send/abc')).toBe(true)
    expect(isPushEndpoint('https://web.push.apple.com/QGx')).toBe(true)
    expect(isPushEndpoint('https://wns2-par02p.notify.windows.com/w/?token=1')).toBe(true)
    expect(isPushEndpoint('http://fcm.googleapis.com/x')).toBe(false)
    expect(isPushEndpoint('https://169.254.169.254/latest')).toBe(false)
    expect(isPushEndpoint('https://fcm.googleapis.com.evil.example/x')).toBe(false)
    expect(isPushEndpoint('https://fcm.googleapis.com:8443/x')).toBe(false)
    const u = await registerUser({ displayName: 'Ivy', username: 'ivy', email: 'ivy@example.com', password: 'secreto123' })
    await expect(saveSubscription(u.id, { ...sub('x'), endpoint: 'https://localhost/x' }, null)).rejects.toMatchObject({ status: 422 })
  })

  it('avisa a su hora local, una vez al día y solo si no ha practicado', async () => {
    const u = await registerUser({ displayName: 'Jo', username: 'jo', email: 'jo@example.com', password: 'secreto123', timezone: 'America/Mexico_City' })
    await saveSubscription(u.id, sub('jo-1'), 'vitest')
    await saveSubscription(u.id, sub('jo-2'), 'vitest')
    expect(await countSubscriptions(u.id)).toBe(2)

    const sent: { endpoint: string; title: string }[] = []
    const fake: PushSender = async (t, p) => {
      sent.push({ endpoint: t.endpoint, title: p.title })
      return t.endpoint.endsWith('jo-2') ? 'gone' : 'ok'
    }
    // Sin hora elegida no se avisa.
    await sendDueReminders(new Date('2026-03-10T20:00:00Z'), fake)
    expect(sent).toHaveLength(0)

    await setReminderHour(u.id, 19) // 19:00 en Ciudad de México = 01:00 UTC del día siguiente
    await sendDueReminders(new Date('2026-03-10T23:30:00Z'), fake) // 17:30 allá: todavía no
    expect(sent).toHaveLength(0)
    const r = await sendDueReminders(new Date('2026-03-11T01:10:00Z'), fake) // 19:10 allá
    expect(r).toMatchObject({ due: 1, sent: 1, removed: 1 })
    expect(sent.map((s) => s.title)).toEqual(['Es hora de aprender', 'Es hora de aprender'])
    expect(await countSubscriptions(u.id)).toBe(1) // la que ya no existe se borró

    await sendDueReminders(new Date('2026-03-11T03:00:00Z'), fake) // mismo día allá: no se repite
    expect(sent).toHaveLength(2)

    // Al día siguiente sí, pero no si ya practicó.
    const user = { id: u.id, timezone: 'America/Mexico_City', dailyGoalXp: 20 }
    const path = (await getTopicPath(topics[1]!.slug, u.id))!
    const lesson = (await getLessonForPlay(path.lessons[0]!.id, u.id))!
    await completeLesson(user, lesson.lesson.id, { answers: perfectAnswers(lesson.steps), durationSec: 60 })
    await setReminderHour(u.id, 0) // ya pasó la hora, sea cual sea el momento de la prueba
    const practiced = await sendDueReminders(new Date(Date.now() + 60_000), fake)
    expect(practiced).toMatchObject({ due: 1, sent: 0, skippedPracticed: 1 })
    expect(sent).toHaveLength(2)
  })

  it('el mensaje cuida la racha', () => {
    expect(reminderMessage(3, 20).title).toContain('racha de 3 días')
    expect(reminderMessage(1, 20).title).toContain('1 día')
    expect(reminderMessage(0, 30).body).toContain('30 XP')
    expect(localHour(new Date('2026-03-11T01:10:00Z'), 'America/Mexico_City')).toBe(19)
    expect(localHour(new Date('2026-03-11T01:10:00Z'), 'Zona/Inventada')).toBe(1)
  })

  it('se puede quitar un dispositivo y apagar el recordatorio', async () => {
    const id = await authenticate('jo', 'secreto123')
    await removeSubscription(id, sub('jo-1').endpoint)
    expect(await countSubscriptions(id)).toBe(0)
    await expect(sendTestNotification(id, async () => 'ok')).rejects.toMatchObject({ status: 404 })
    await setReminderHour(id, null)
    expect((await getUser(id)).reminderHour).toBeNull()
  })
})

describe('fase 3: sin conexión', () => {
  it('acepta la hora en que se hizo la lección, sin fechas futuras ni muy viejas', () => {
    const now = new Date('2026-05-10T12:00:00Z')
    expect(practicedAt(undefined, now)).toEqual(now)
    expect(practicedAt('2026-05-09T22:00:00Z', now).toISOString()).toBe('2026-05-09T22:00:00.000Z')
    expect(practicedAt('2026-06-01T00:00:00Z', now)).toEqual(now)
    expect(practicedAt('2026-01-01T00:00:00Z', now).toISOString()).toBe('2026-05-07T12:00:00.000Z')
    expect(practicedAt('no-es-fecha', now)).toEqual(now)
  })

  it('abre la siguiente lección cuando se termina una sin conexión', () => {
    const l = (id: string, status: 'completed' | 'current' | 'locked') => ({ id, title: id, summary: '', xp: 10, minutes: 5, status, steps: [] })
    const lessons = [l('a', 'completed'), l('b', 'current'), l('c', 'locked'), l('d', 'locked')]
    expect(offlineStatuses(lessons, new Set())).toEqual(['completed', 'current', 'locked', 'locked'])
    expect(offlineStatuses(lessons, new Set(['b']))).toEqual(['completed', 'completed', 'current', 'locked'])
    expect(offlineStatuses(lessons, new Set(['b', 'c']))).toEqual(['completed', 'completed', 'completed', 'current'])
  })

  it('una lección hecha ayer sin conexión cuenta para la racha de ayer', async () => {
    const u = await registerUser({ displayName: 'Kai', username: 'kai', email: 'kai@example.com', password: 'secreto123' })
    const user = { id: u.id, timezone: 'UTC', dailyGoalXp: 20 }
    const data = (await getTopicForOffline(topics[2]!.slug, u.id))!
    expect(data.lessons.every((x) => x.steps.length > 0)).toBe(true)
    expect(data.lessons.map((x) => x.status)).toEqual(['current', ...data.lessons.slice(1).map(() => 'locked')])
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const r = await completeLesson(user, data.lessons[0]!.id, {
      answers: perfectAnswers(data.lessons[0]!.steps),
      durationSec: 60,
      completedAt: yesterday,
    })
    expect(r.stats.today.xp).toBe(0)
    expect(r.stats.streak).toMatchObject({ current: 1, activeToday: false })
  })
})
