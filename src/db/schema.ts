import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  vector,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    oidcSub: text('oidc_sub').unique(),
    email: text('email').notNull(),
    passwordHash: text('password_hash'),
    displayName: text('display_name'),
    role: text('role').notNull().default('user'),
    preferredLang: text('preferred_lang').notNull().default('vi'),
    readingMode: text('reading_mode').notNull().default('psychology'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('users_email_lower_unique')
      .on(sql`lower(${table.email})`)
      .where(sql`${table.email} IS NOT NULL`),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    oidcSid: text('oidc_sid'),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('sessions_user_idx').on(table.userId),
    index('sessions_expires_idx').on(table.expiresAt),
    index('sessions_oidc_sid_idx').on(table.oidcSid),
  ],
);

export const birthProfiles = pgTable(
  'birth_profiles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    birthDate: text('birth_date').notNull(),
    birthTime: text('birth_time'),
    birthTimeKnown: boolean('birth_time_known').notNull().default(true),
    birthPlace: text('birth_place').notNull(),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    timezoneOffset: doublePrecision('timezone_offset').notNull().default(7),
    gender: text('gender').notNull().default('male'),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('birth_profiles_user_idx').on(table.userId)],
);

export const tarotJournals = pgTable(
  'tarot_journals',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    profileId: integer('profile_id').references(() => birthProfiles.id, {
      onDelete: 'set null',
    }),
    system: text('system').notNull().default('tarot'),
    title: text('title').notNull(),
    question: text('question'),
    spreadType: text('spread_type'),
    cardsJson: jsonb('cards_json'),
    reflection: text('reflection').notNull().default(''),
    aiSummary: text('ai_summary'),
    tags: text('tags').array().notNull().default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('tarot_journals_user_idx').on(table.userId),
    index('tarot_journals_system_idx').on(table.system),
  ],
);

export const readingCache = pgTable(
  'reading_cache',
  {
    id: serial('id').primaryKey(),
    cacheKey: text('cache_key').notNull().unique(),
    system: text('system').notNull(),
    school: text('school').notNull().default('default'),
    lang: text('lang').notNull().default('vi'),
    readingMode: text('reading_mode').notNull().default('psychology'),
    modelUsed: text('model_used').notNull(),
    citationsJson: jsonb('citations_json').notNull().default([]),
    content: text('content').notNull(),
    hitCount: integer('hit_count').notNull().default(1),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('reading_cache_system_idx').on(table.system, table.school)],
);

export const knowledgeChunks = pgTable(
  'knowledge_chunks',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    system: text('system').notNull(),
    school: text('school').notNull().default('general'),
    entities: text('entities').array().notNull().default([]),
    sourceBook: text('source_book').notNull(),
    chapter: text('chapter').notNull(),
    titleVi: text('title_vi').notNull(),
    titleEn: text('title_en').notNull(),
    contentVi: text('content_vi').notNull(),
    contentEn: text('content_en').notNull(),
    embedding: vector('embedding', { dimensions: 256 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('knowledge_chunks_system_school_idx').on(table.system, table.school),
  ],
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    sessionId: text('session_id').notNull(),
    system: text('system').notNull(),
    role: text('role').notNull(),
    content: text('content').notNull(),
    citationsJson: jsonb('citations_json').notNull().default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('chat_messages_user_session_idx').on(table.userId, table.sessionId)],
);

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  profiles: many(birthProfiles),
  journals: many(tarotJournals),
  messages: many(chatMessages),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  owner: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const birthProfilesRelations = relations(birthProfiles, ({ one, many }) => ({
  owner: one(users, {
    fields: [birthProfiles.userId],
    references: [users.id],
  }),
  journals: many(tarotJournals),
}));

export const tarotJournalsRelations = relations(tarotJournals, ({ one }) => ({
  owner: one(users, {
    fields: [tarotJournals.userId],
    references: [users.id],
  }),
  profile: one(birthProfiles, {
    fields: [tarotJournals.profileId],
    references: [birthProfiles.id],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  owner: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));
