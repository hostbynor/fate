import { NextRequest } from 'next/server';
import { desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../../../src/db/index.ts';
import { knowledgeChunks, readingCache } from '../../../../src/db/schema.ts';
import { ensureKnowledgeSeeded, upsertKnowledgeUnits } from '../../../../src/rag/retriever.ts';
import { requireAuthenticatedUser, verifySameOriginMutation } from '../../../../src/lib/auth-server.ts';
import { getConfiguredModels } from '../../../../src/ai/gemini.ts';

const CreateKnowledgeSchema = z.object({
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
  system: z.enum(['tu_vi', 'bat_tu', 'western', 'zodiac', 'tarot']),
  school: z.string().trim().min(1).max(60),
  entities: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
  sourceBook: z.string().trim().min(2).max(200),
  chapter: z.string().trim().min(1).max(200),
  titleVi: z.string().trim().min(2).max(240),
  titleEn: z.string().trim().min(2).max(240),
  contentVi: z.string().trim().min(10).max(5000),
  contentEn: z.string().trim().min(10).max(5000),
});

export async function GET(req: NextRequest) {
  const user = await requireAuthenticatedUser(req);
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return Response.json({ error: 'Admin privileges required.' }, { status: 403 });
  }

  await ensureKnowledgeSeeded();
  const systemFilter = req.nextUrl.searchParams.get('system');

  try {
    const countsBySystem = await db
      .select({
        system: knowledgeChunks.system,
        school: knowledgeChunks.school,
        count: sql<number>`count(*)::int`,
      })
      .from(knowledgeChunks)
      .groupBy(knowledgeChunks.system, knowledgeChunks.school);

    const cacheStats = await db
      .select({
        entries: sql<number>`count(*)::int`,
        totalHits: sql<number>`coalesce(sum(${readingCache.hitCount}), 0)::int`,
      })
      .from(readingCache);

    const items = systemFilter && ['tu_vi', 'bat_tu', 'western', 'zodiac', 'tarot'].includes(systemFilter)
      ? await db
          .select({
            id: knowledgeChunks.id,
            slug: knowledgeChunks.slug,
            system: knowledgeChunks.system,
            school: knowledgeChunks.school,
            entities: knowledgeChunks.entities,
            sourceBook: knowledgeChunks.sourceBook,
            chapter: knowledgeChunks.chapter,
            titleVi: knowledgeChunks.titleVi,
            titleEn: knowledgeChunks.titleEn,
            contentVi: knowledgeChunks.contentVi,
            contentEn: knowledgeChunks.contentEn,
            createdAt: knowledgeChunks.createdAt,
          })
          .from(knowledgeChunks)
          .where(eq(knowledgeChunks.system, systemFilter))
          .orderBy(desc(knowledgeChunks.id))
          .limit(60)
      : await db
          .select({
            id: knowledgeChunks.id,
            slug: knowledgeChunks.slug,
            system: knowledgeChunks.system,
            school: knowledgeChunks.school,
            entities: knowledgeChunks.entities,
            sourceBook: knowledgeChunks.sourceBook,
            chapter: knowledgeChunks.chapter,
            titleVi: knowledgeChunks.titleVi,
            titleEn: knowledgeChunks.titleEn,
            contentVi: knowledgeChunks.contentVi,
            contentEn: knowledgeChunks.contentEn,
            createdAt: knowledgeChunks.createdAt,
          })
          .from(knowledgeChunks)
          .orderBy(desc(knowledgeChunks.id))
          .limit(40);

    return Response.json({
      countsBySystem,
      cacheStats: cacheStats[0] ?? { entries: 0, totalHits: 0 },
      models: getConfiguredModels(),
      items,
    });
  } catch (error) {
    console.error('Failed to query knowledge stats:', error);
    return Response.json({ error: 'Unable to query knowledge base.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return Response.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const user = await requireAuthenticatedUser(req);
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return Response.json({ error: 'Admin privileges required.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = CreateKnowledgeSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid knowledge chunk', details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    await upsertKnowledgeUnits([parsed.data]);
    return Response.json({ savedSlug: parsed.data.slug }, { status: 201 });
  } catch (error) {
    console.error('Failed to upsert knowledge chunk:', error);
    return Response.json({ error: 'Unable to save knowledge unit.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return Response.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const user = await requireAuthenticatedUser(req);
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return Response.json({ error: 'Admin privileges required.' }, { status: 403 });
  }

  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Valid id required.' }, { status: 400 });
  }

  try {
    await db.delete(knowledgeChunks).where(eq(knowledgeChunks.id, id));
    return Response.json({ deletedId: id });
  } catch (error) {
    console.error('Failed to delete knowledge chunk:', error);
    return Response.json({ error: 'Unable to delete knowledge unit.' }, { status: 500 });
  }
}
