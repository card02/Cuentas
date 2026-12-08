import { sql } from 'drizzle-orm'
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

/** Columna binaria de Postgres (bytea). Se usa para guardar la foto de perfil ya reducida. */
const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => 'bytea',
})

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

// ─── Usuarios y sesiones ────────────────────────────────────────────────────

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    username: text('username').notNull(),
    displayName: text('display_name').notNull(),
    /** Null en cuentas creadas con Google que todavía no definen una contraseña. */
    passwordHash: text('password_hash'),
    /** 'user' o 'admin' (los administradores usan el editor de contenido). */
    role: text('role').notNull().default('user'),
    /** Cuándo se comprobó que el correo es de la persona (Google o un enlace enviado al correo). */
    emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
    bio: text('bio').notNull().default(''),
    avatar: bytea('avatar'),
    avatarMime: text('avatar_mime'),
    avatarUpdatedAt: timestamp('avatar_updated_at', { withTimezone: true }),
    dailyGoalXp: integer('daily_goal_xp').notNull().default(30),
    timezone: text('timezone').notNull().default('America/Guatemala'),
    /** Hora local (0–23) del recordatorio diario de racha; null = sin recordatorio. */
    reminderHour: integer('reminder_hour'),
    /** Último día local (AAAA-MM-DD) en que se envió el recordatorio, para no repetirlo. */
    lastReminderOn: text('last_reminder_on'),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('users_email_key').on(sql`lower(${t.email})`),
    uniqueIndex('users_username_key').on(sql`lower(${t.username})`),
  ],
)

export const sessions = pgTable(
  'sessions',
  {
    /** SHA-256 del token que guarda la cookie: el token en claro nunca se almacena. */
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    userAgent: text('user_agent'),
    createdAt: createdAt(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
)

/** Cuentas externas vinculadas (por ahora, Google). */
export const oauthAccounts = pgTable(
  'oauth_accounts',
  {
    provider: text('provider').notNull(),
    providerUserId: text('provider_user_id').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerUserId] }), index('oauth_accounts_user_idx').on(t.userId)],
)

/** Enlaces para restablecer la contraseña. Como en las sesiones, solo se guarda el hash del token. */
export const passwordResets = pgTable(
  'password_resets',
  {
    id: text('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index('password_resets_user_idx').on(t.userId, t.createdAt)],
)

/** Suscripciones a notificaciones push (una por navegador o celular). */
export const pushSubscriptions = pgTable(
  'push_subscriptions',
  {
    endpoint: text('endpoint').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    userAgent: text('user_agent'),
    createdAt: createdAt(),
  },
  (t) => [index('push_subscriptions_user_idx').on(t.userId)],
)

// ─── Contenido: áreas → temas → lecciones → pasos ───────────────────────────
//
// `source` indica quién manda sobre la fila: 'code' (archivos de content/, se recargan en cada
// despliegue) o 'editor' (creada o cambiada en el editor de la app: la recarga ya no la pisa).

export const areas = pgTable('areas', {
  slug: text('slug').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  sort: integer('sort').notNull().default(0),
})

export const topics = pgTable(
  'topics',
  {
    slug: text('slug').primaryKey(),
    areaSlug: text('area_slug')
      .notNull()
      .references(() => areas.slug, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    tagline: text('tagline').notNull(),
    description: text('description').notNull(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    sort: integer('sort').notNull().default(0),
    published: boolean('published').notNull().default(true),
    source: text('source').notNull().default('code'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('topics_area_idx').on(t.areaSlug)],
)

export const lessons = pgTable(
  'lessons',
  {
    id: text('id').primaryKey(),
    topicSlug: text('topic_slug')
      .notNull()
      .references(() => topics.slug, { onDelete: 'cascade' }),
    sort: integer('sort').notNull(),
    title: text('title').notNull(),
    summary: text('summary').notNull(),
    xp: integer('xp').notNull().default(10),
    minutes: integer('minutes').notNull().default(5),
    /** Las lecciones nuevas del editor nacen como borrador hasta que se publican. */
    published: boolean('published').notNull().default(true),
    source: text('source').notNull().default('code'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('lessons_topic_idx').on(t.topicSlug, t.sort)],
)

export const lessonSteps = pgTable(
  'lesson_steps',
  {
    id: text('id').primaryKey(),
    lessonId: text('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    sort: integer('sort').notNull(),
    kind: text('kind').notNull(),
    /** Contenido del paso (concepto o ejercicio). Su forma depende de `kind`: ver src/lib/steps.ts. */
    data: jsonb('data').notNull(),
  },
  (t) => [index('lesson_steps_lesson_idx').on(t.lessonId, t.sort)],
)

/** Imágenes subidas desde el editor de contenido (se sirven en /api/media/<id>). */
export const media = pgTable('media', {
  id: uuid('id').primaryKey().defaultRandom(),
  bytes: bytea('bytes').notNull(),
  mime: text('mime').notNull(),
  name: text('name').notNull(),
  size: integer('size').notNull(),
  uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
})

// ─── Progreso del usuario ───────────────────────────────────────────────────

export const lessonProgress = pgTable(
  'lesson_progress',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    lessonId: text('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    completions: integer('completions').notNull().default(0),
    bestAccuracy: integer('best_accuracy').notNull().default(0),
    firstCompletedAt: timestamp('first_completed_at', { withTimezone: true }).notNull().defaultNow(),
    lastCompletedAt: timestamp('last_completed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] })],
)

/** Cada lección terminada. Sirve de historial de XP y para calcular la racha. */
export const lessonAttempts = pgTable(
  'lesson_attempts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    lessonId: text('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    correct: integer('correct').notNull(),
    total: integer('total').notNull(),
    xp: integer('xp').notNull(),
    durationSec: integer('duration_sec').notNull().default(0),
    answers: jsonb('answers').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('lesson_attempts_user_idx').on(t.userId, t.createdAt)],
)

/**
 * Repaso con repetición espaciada (sistema Leitner): un registro por ejercicio que la persona
 * ya respondió. box sube con cada acierto (el ejercicio vuelve cada vez más tarde) y vuelve a 0
 * con un error (vuelve de inmediato). step_id no tiene llave foránea a propósito: al recargar el
 * contenido los pasos se reemplazan y el historial de repaso debe conservarse.
 */
export const stepReviews = pgTable(
  'step_reviews',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    stepId: text('step_id').notNull(),
    lessonId: text('lesson_id').notNull(),
    box: integer('box').notNull().default(0),
    dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
    correctCount: integer('correct_count').notNull().default(0),
    wrongCount: integer('wrong_count').notNull().default(0),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.stepId] }), index('step_reviews_due_idx').on(t.userId, t.dueAt)],
)

/** Sesiones de repaso terminadas (dan XP y cuentan para la racha). */
export const reviewSessions = pgTable(
  'review_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    correct: integer('correct').notNull(),
    total: integer('total').notNull(),
    xp: integer('xp').notNull(),
    durationSec: integer('duration_sec').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index('review_sessions_user_idx').on(t.userId, t.createdAt)],
)

/** Retos del laboratorio SQL resueltos (el XP se gana una sola vez por reto). */
export const labSolutions = pgTable(
  'lab_solutions',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    challengeId: text('challenge_id').notNull(),
    xp: integer('xp').notNull(),
    attempts: integer('attempts').notNull().default(1),
    query: text('query').notNull(),
    solvedAt: timestamp('solved_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.challengeId] }), index('lab_solutions_user_idx').on(t.userId, t.solvedAt)],
)

/** Logros desbloqueados. Las definiciones viven en src/lib/achievements.ts. */
export const userAchievements = pgTable(
  'user_achievements',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    achievementId: text('achievement_id').notNull(),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.achievementId] })],
)

export type User = typeof users.$inferSelect
export type Topic = typeof topics.$inferSelect
export type Lesson = typeof lessons.$inferSelect
export type LessonStepRow = typeof lessonSteps.$inferSelect
