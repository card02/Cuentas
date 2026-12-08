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
    passwordHash: text('password_hash').notNull(),
    bio: text('bio').notNull().default(''),
    avatar: bytea('avatar'),
    avatarMime: text('avatar_mime'),
    avatarUpdatedAt: timestamp('avatar_updated_at', { withTimezone: true }),
    dailyGoalXp: integer('daily_goal_xp').notNull().default(30),
    timezone: text('timezone').notNull().default('America/Guatemala'),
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

// ─── Contenido: áreas → temas → lecciones → pasos ───────────────────────────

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

export type User = typeof users.$inferSelect
export type Topic = typeof topics.$inferSelect
export type Lesson = typeof lessons.$inferSelect
export type LessonStepRow = typeof lessonSteps.$inferSelect
