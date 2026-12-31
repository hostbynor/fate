import { NextRequest } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../../src/db/index.ts';
import { birthProfiles } from '../../../src/db/schema.ts';
import { requireAuthenticatedUser, verifySameOriginMutation } from '../../../src/lib/auth-server.ts';

const ProfileSchema = z.object({
  name: z.string().trim().min(1).max(100),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  birthTimeKnown: z.boolean().default(true),
  birthPlace: z.string().trim().min(1).max(140),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezoneOffset: z.number().min(-12).max(14).default(7),
  gender: z.enum(['male', 'female']).default('female'),
  isDefault: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  const user = await requireAuthenticatedUser(req);
  if (!user) {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const rows = await db
      .select()
      .from(birthProfiles)
      .where(eq(birthProfiles.userId, user.id))
      .orderBy(desc(birthProfiles.isDefault), desc(birthProfiles.updatedAt));
    return Response.json({ profiles: rows });
  } catch (error) {
    console.error('Failed to fetch profiles:', error);
    return Response.json({ error: 'Unable to load birth profiles.' }, { status: 500 });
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

  const parsed = ProfileSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid profile data', details: parsed.error.flatten() }, { status: 400 });
  }

  try {
    if (parsed.data.isDefault) {
      await db
        .update(birthProfiles)
        .set({ isDefault: false })
        .where(eq(birthProfiles.userId, user.id));
    }

    const inserted = await db
      .insert(birthProfiles)
      .values({
        userId: user.id,
        name: parsed.data.name,
        birthDate: parsed.data.birthDate,
        birthTime: parsed.data.birthTimeKnown ? (parsed.data.birthTime ?? '12:00') : null,
        birthTimeKnown: parsed.data.birthTimeKnown,
        birthPlace: parsed.data.birthPlace,
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
        timezoneOffset: parsed.data.timezoneOffset,
        gender: parsed.data.gender,
        isDefault: parsed.data.isDefault,
      })
      .returning();

    return Response.json({ profile: inserted[0] }, { status: 201 });
  } catch (error) {
    console.error('Failed to save profile:', error);
    return Response.json({ error: 'Unable to save birth profile.' }, { status: 500 });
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
    return Response.json({ error: 'Valid profile id required.' }, { status: 400 });
  }

  try {
    const deleted = await db
      .delete(birthProfiles)
      .where(and(eq(birthProfiles.id, id), eq(birthProfiles.userId, user.id)))
      .returning();

    if (deleted.length === 0) {
      return Response.json({ error: 'Profile not found.' }, { status: 404 });
    }
    return Response.json({ deletedId: id });
  } catch (error) {
    console.error('Failed to delete profile:', error);
    return Response.json({ error: 'Unable to delete birth profile.' }, { status: 500 });
  }
}
