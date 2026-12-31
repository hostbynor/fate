import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { and, eq, isNotNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../../../src/db/index.ts';
import { users } from '../../../../src/db/schema.ts';
import { hashPassword } from '../../../../src/lib/password.ts';
import { isOidcEnabled } from '../../../../src/lib/oidc.ts';
import {
  attachSessionCookie,
  createSessionForUser,
  createSlidingWindowRateLimiter,
  getClientIp,
  isConfiguredAdminEmail,
  normalizeEmail,
  verifySameOriginMutation,
} from '../../../../src/lib/auth-server.ts';

const RegisterSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(1).max(100).optional(),
});

const registerIpLimiter = createSlidingWindowRateLimiter({
  maxRequests: 10,
  windowMs: 15 * 60 * 1000,
  maxKeys: 5000,
});

const registerEmailLimiter = createSlidingWindowRateLimiter({
  maxRequests: 5,
  windowMs: 15 * 60 * 1000,
  maxKeys: 5000,
});

// Fixed advisory lock key to serialize first-admin check & assignment across concurrent registrations.
const ADMIN_BOOTSTRAP_LOCK_KEY = 739182451;

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === '23505' || e.cause?.code === '23505';
}

export async function POST(req: NextRequest) {
  if (isOidcEnabled()) {
    return NextResponse.json(
      { error: 'Đăng ký cục bộ đã tắt khi bật HostByNor SSO.' },
      { status: 403 },
    );
  }
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const clientIp = getClientIp(req);
  const ipLimit = registerIpLimiter.check(`ip:${clientIp}`);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: 'Quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Email hợp lệ và mật khẩu tối thiểu 8 ký tự là bắt buộc.' },
      { status: 400 },
    );
  }

  const email = normalizeEmail(parsed.data.email);
  const emailLimit = registerEmailLimiter.check(`email:${email}`);
  if (!emailLimit.allowed) {
    return NextResponse.json(
      { error: 'Quá nhiều yêu cầu đăng ký cho email này. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSeconds) } },
    );
  }

  const displayName = parsed.data.displayName?.trim() || email.split('@')[0];

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    const uid = `pg_${crypto.randomUUID()}`;

    const result = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(${ADMIN_BOOTSTRAP_LOCK_KEY})`);

      const existing = await tx
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`)
        .limit(1);

      if (existing.length > 0) {
        return { duplicate: true as const };
      }

      let isAdmin = isConfiguredAdminEmail(email);
      if (!isAdmin) {
        const existingAdmin = await tx
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.role, 'admin'), isNotNull(users.passwordHash)))
          .limit(1);
        isAdmin = existingAdmin.length === 0;
      }

      const [created] = await tx
        .insert(users)
        .values({
          uid,
          email,
          passwordHash,
          displayName,
          role: isAdmin ? 'admin' : 'user',
          preferredLang: 'vi',
          readingMode: 'psychology',
        })
        .returning();

      return { duplicate: false as const, created };
    });

    if (result.duplicate) {
      return NextResponse.json(
        { error: 'Email này đã được đăng ký. Vui lòng đăng nhập.' },
        { status: 409 },
      );
    }

    const { created } = result;
    const rawToken = await createSessionForUser(created.id);
    const res = NextResponse.json(
      {
        user: {
          id: created.id,
          uid: created.uid,
          email: created.email,
          displayName: created.displayName,
          role: created.role === 'admin' ? 'admin' : 'user',
          preferredLang: created.preferredLang === 'en' ? 'en' : 'vi',
          readingMode: created.readingMode === 'academic' ? 'academic' : 'psychology',
        },
      },
      { status: 201 },
    );
    attachSessionCookie(res, rawToken, req);
    return res;
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      return NextResponse.json(
        { error: 'Email này đã được đăng ký. Vui lòng đăng nhập.' },
        { status: 409 },
      );
    }
    console.error('Register error:', err);
    return NextResponse.json({ error: 'Không thể tạo tài khoản lúc này.' }, { status: 500 });
  }
}
