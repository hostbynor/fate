import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const sqlHost = process.env['SQL_HOST'];
const isUnixSocket = typeof sqlHost === 'string' && sqlHost.startsWith('/');
const port = !isUnixSocket && process.env['SQL_PORT'] ? Number(process.env['SQL_PORT']) : undefined;

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'postgresql',
  dbCredentials: {
    host: sqlHost || 'localhost',
    ...(port ? { port } : {}),
    user: process.env['SQL_ADMIN_USER'] || process.env['SQL_USER'] || 'postgres',
    password: process.env['SQL_ADMIN_PASSWORD'] || process.env['SQL_PASSWORD'] || '',
    database: process.env['SQL_DB_NAME'] || 'postgres',
    ssl: false,
  },
});
