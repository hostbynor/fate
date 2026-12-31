import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../../src/db/index.ts';
import { users } from '../../../src/db/schema.ts';
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  hasAnyInternalAdmin,
  requireAuthenticatedUser,
  verifySameOriginMutation,
} from '../../../src/lib/auth-server.ts';
import {
  OIDC_ID_TOKEN_COOKIE_NAME,
  attachCookie,
  isHttpsReq,
} from '../../../src/lib/oidc.ts';

const UpdateMeSchema = z
  .object({
    preferredLang: z.enum(['vi', 'en']).optional(),
    readingMode: z.enum(['psychology', 'academic']).optional(),
    displayName: z.string().trim().min(1).max(100).optional(),
  })
  .refine(
    (v) =>
      v.preferredLang !== undefined ||
      v.readingMode !== undefined ||
      v.displayName !== undefined,
    { message: 'At least one field must be provided.' },
  );

export async function GET(req: NextRequest) {
  const [user, hasAdmin] = await Promise.all([
    requireAuthenticatedUser(req),
    hasAnyInternalAdmin().catch(() => true),
  ]);

  if (!user) {
    const res = NextResponse.json(
      {
        authenticated: false,
        role: 'guest',
        hasAnyAdmin: hasAdmin,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
    if (req.cookies.get(SESSION_COOKIE_NAME)?.value) {
      clearSessionCookie(res, req);
    }
    const secure = isHttpsReq(req);
    attachCookie(res, OIDC_ID_TOKEN_COOKIE_NAME, '', 0, secure, '/api/auth');
    attachCookie(res, OIDC_ID_TOKEN_COOKIE_NAME, '', 0, secure, '/');
    return res;
  }

  return NextResponse.json(
    {
      authenticated: true,
      hasAnyAdmin: hasAdmin,
      id: user.id,
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      preferredLang: user.preferredLang,
      readingMode: user.readingMode,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function PATCH(req: NextRequest) {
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

  const parsed = UpdateMeSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: 'Invalid profile preference payload.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updates: Partial<{
    preferredLang: 'vi' | 'en';
    readingMode: 'psychology' | 'academic';
    displayName: string;
  }> = {};
  if (parsed.data.preferredLang !== undefined) updates.preferredLang = parsed.data.preferredLang;
  if (parsed.data.readingMode !== undefined) updates.readingMode = parsed.data.readingMode;
  if (parsed.data.displayName !== undefined) updates.displayName = parsed.data.displayName;

  try {
    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, user.id))
      .returning({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        preferredLang: users.preferredLang,
        readingMode: users.readingMode,
      });

    if (!updated) {
      return Response.json({ error: 'User not found.' }, { status: 404 });
    }

    return Response.json({
      authenticated: true,
      id: updated.id,
      uid: updated.uid,
      email: updated.email,
      displayName: updated.displayName,
      role: updated.role === 'admin' ? 'admin' : 'user',
      preferredLang: updated.preferredLang === 'en' ? 'en' : 'vi',
      readingMode: updated.readingMode === 'academic' ? 'academic' : 'psychology',
    });
  } catch (err) {
    console.error('Failed to update user preferences:', err);
    return Response.json({ error: 'Unable to update preferences.' }, { status: 500 });
  }
}
