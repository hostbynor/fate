import { NextRequest } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../../src/db/index.ts';
import { tarotJournals } from '../../../src/db/schema.ts';
import { requireAuthenticatedUser, verifySameOriginMutation } from '../../../src/lib/auth-server.ts';

const CreateJournalSchema = z.object({
  system: z.enum(['tarot', 'tu_vi', 'bat_tu', 'western', 'cross_system']).default('tarot'),
  title: z.string().trim().min(1).max(160),
  question: z.string().max(600).optional().nullable(),
  spreadType: z.string().max(60).optional().nullable(),
  cardsJson: z.unknown().optional(),
  reflection: z.string().max(4000).default(''),
  aiSummary: z.string().max(10000).optional().nullable(),
  tags: z.array(z.string().max(40)).max(12).default([]),
});

export async function GET(req: NextRequest) {
  const user = await requireAuthenticatedUser(req);
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const rows = await db
      .select()
      .from(tarotJournals)
      .where(eq(tarotJournals.userId, user.id))
      .orderBy(desc(tarotJournals.createdAt))
      .limit(100);
    return Response.json({ journals: rows });
  } catch (error) {
    console.error('Failed to fetch journals:', error);
    return Response.json({ error: 'Unable to load journal entries.' }, { status: 500 });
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = CreateJournalSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid journal entry', details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const inserted = await db
      .insert(tarotJournals)
      .values({
        userId: user.id,
        system: parsed.data.system,
        title: parsed.data.title,
        question: parsed.data.question ?? null,
        spreadType: parsed.data.spreadType ?? null,
        cardsJson: parsed.data.cardsJson ?? null,
        reflection: parsed.data.reflection,
        aiSummary: parsed.data.aiSummary ?? null,
        tags: parsed.data.tags,
      })
      .returning();

    return Response.json({ journal: inserted[0] }, { status: 201 });
  } catch (error) {
    console.error('Failed to create journal entry:', error);
    return Response.json({ error: 'Unable to save journal entry.' }, { status: 500 });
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

  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Valid journal id required.' }, { status: 400 });
  }

  try {
    const deleted = await db
      .delete(tarotJournals)
      .where(and(eq(tarotJournals.id, id), eq(tarotJournals.userId, user.id)))
      .returning();

    if (deleted.length === 0) {
      return Response.json({ error: 'Journal entry not found.' }, { status: 404 });
    }
    return Response.json({ deletedId: id });
  } catch (error) {
    console.error('Failed to delete journal entry:', error);
    return Response.json({ error: 'Unable to delete journal entry.' }, { status: 500 });
  }
}
