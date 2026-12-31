import pg from 'pg';

const { Client } = pg;

function buildConfig() {
  const sqlHost = process.env.SQL_HOST || 'localhost';
  const isUnixSocket = sqlHost.startsWith('/');
  const port = !isUnixSocket && process.env.SQL_PORT ? Number(process.env.SQL_PORT) : undefined;
  return {
    host: sqlHost,
    ...(port ? { port } : {}),
    user: process.env.SQL_USER || 'minhkinh',
    password: process.env.SQL_PASSWORD || '',
    database: process.env.SQL_DB_NAME || 'minhkinh',
    connectionTimeoutMillis: 10000,
  };
}

const SCHEMA_SQL = `
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  uid text NOT NULL UNIQUE,
  oidc_sub text UNIQUE,
  email text NOT NULL,
  password_hash text,
  display_name text,
  role text NOT NULL DEFAULT 'user',
  preferred_lang text NOT NULL DEFAULT 'vi',
  reading_mode text NOT NULL DEFAULT 'psychology',
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS oidc_sub text;
CREATE UNIQUE INDEX IF NOT EXISTS users_oidc_sub_unique ON users (oidc_sub) WHERE oidc_sub IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique ON users (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS sessions (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  oidc_sid text,
  expires_at timestamp NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS oidc_sid text;
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions (expires_at);
CREATE INDEX IF NOT EXISTS sessions_oidc_sid_idx ON sessions (oidc_sid);

CREATE TABLE IF NOT EXISTS birth_profiles (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  birth_date text NOT NULL,
  birth_time text,
  birth_time_known boolean NOT NULL DEFAULT true,
  birth_place text NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  timezone_offset double precision NOT NULL DEFAULT 7,
  gender text NOT NULL DEFAULT 'male',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS birth_profiles_user_idx ON birth_profiles (user_id);

CREATE TABLE IF NOT EXISTS tarot_journals (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  profile_id integer REFERENCES birth_profiles(id) ON DELETE SET NULL,
  system text NOT NULL DEFAULT 'tarot',
  title text NOT NULL,
  question text,
  spread_type text,
  cards_json jsonb,
  reflection text NOT NULL DEFAULT '',
  ai_summary text,
  tags text[] NOT NULL DEFAULT '{}'::text[],
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tarot_journals_user_idx ON tarot_journals (user_id);
CREATE INDEX IF NOT EXISTS tarot_journals_system_idx ON tarot_journals (system);

CREATE TABLE IF NOT EXISTS reading_cache (
  id serial PRIMARY KEY,
  cache_key text NOT NULL UNIQUE,
  system text NOT NULL,
  school text NOT NULL DEFAULT 'default',
  lang text NOT NULL DEFAULT 'vi',
  reading_mode text NOT NULL DEFAULT 'psychology',
  model_used text NOT NULL,
  citations_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  content text NOT NULL,
  hit_count integer NOT NULL DEFAULT 1,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reading_cache_system_idx ON reading_cache (system, school);

CREATE TABLE IF NOT EXISTS knowledge_chunks (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  system text NOT NULL,
  school text NOT NULL DEFAULT 'general',
  entities text[] NOT NULL DEFAULT '{}'::text[],
  source_book text NOT NULL,
  chapter text NOT NULL,
  title_vi text NOT NULL,
  title_en text NOT NULL,
  content_vi text NOT NULL,
  content_en text NOT NULL,
  embedding vector(256),
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS knowledge_chunks_system_school_idx ON knowledge_chunks (system, school);

CREATE TABLE IF NOT EXISTS chat_messages (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id text NOT NULL,
  system text NOT NULL,
  role text NOT NULL,
  content text NOT NULL,
  citations_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_messages_user_session_idx ON chat_messages (user_id, session_id);
`;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const maxAttempts = 20;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const client = new Client(buildConfig());
    try {
      await client.connect();
      await client.query(SCHEMA_SQL);
      await client.end();
      console.log('[ensure-schema] PostgreSQL + pgvector schema ready.');
      return;
    } catch (err) {
      try {
        await client.end();
      } catch {}
      console.warn(
        `[ensure-schema] Attempt ${attempt}/${maxAttempts} failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      if (attempt === maxAttempts) {
        process.exit(1);
      }
      await sleep(2000);
    }
  }
}

main();
