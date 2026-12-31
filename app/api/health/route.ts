import { sql } from 'drizzle-orm';
import { db } from '../../../src/db/index.ts';

export async function GET() {
  try {
    await db.execute(sql`SELECT 1`);
    return Response.json({ ok: true, db: 'up' }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('Healthcheck DB probe failed:', err);
    return Response.json(
      { ok: false, db: 'down' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
