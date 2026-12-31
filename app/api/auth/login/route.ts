import { NextRequest, NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../../../src/db/index.ts';
import { users } from '../../../../src/db/schema.ts';
import { DUMMY_PASSWORD_HASH, verifyPassword } from '../../../../src/lib/password.ts';
import { isOidcEnabled } from '../../../../src/lib/oidc.ts';
import {
  attachSessionCookie,
  createSessionForUser,
  createSlidingWindowRateLimiter,
  getClientIp,
  normalizeEmail,
  verifySameOriginMutation,
} from '../../../../src/lib/auth-server.ts';

const LoginSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(128),
});

const loginIpLimiter = createSlidingWindowRateLimiter({
  maxRequests: 20,
  windowMs: 15 * 60 * 1000,
  maxKeys: 5000,
});

const loginEmailLimiter = createSlidingWindowRateLimiter({
  maxRequests: 10,
  windowMs: 15 * 60 * 1000,
  maxKeys: 5000,
});

export async function POST(req: NextRequest) {
  if (isOidcEnabled()) {
    return NextResponse.json(
      { error: 'Đăng nhập bằng mật khẩu nội bộ đã tắt khi bật HostByNor SSO.' },
      { status: 403 },
    );
  }
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const clientIp = getClientIp(req);
  const ipLimit = loginIpLimiter.check(`ip:${clientIp}`);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: 'Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Vui lòng nhập email và mật khẩu hợp lệ.' }, { status: 400 });
  }

  const email = normalizeEmail(parsed.data.email);
  const emailLimit = loginEmailLimiter.check(`email:${email}`);
  if (!emailLimit.allowed) {
    return NextResponse.json(
      { error: 'Quá nhiều lần thử đăng nhập cho tài khoản này. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(emailLimit.retryAfterSeconds) } },
    );
  }

  try {
    const rows = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${email}`)
      .limit(1);

    const user = rows[0];
    const hashToCheck = user?.passwordHash || DUMMY_PASSWORD_HASH;
    const ok = await verifyPassword(parsed.data.password, hashToCheck);
    if (!user || !user.passwordHash || !ok) {
      return NextResponse.json({ error: 'Email hoặc mật khẩu không chính xác.' }, { status: 401 });
    }

    const rawToken = await createSessionForUser(user.id);
    const res = NextResponse.json({
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        role: user.role === 'admin' ? 'admin' : 'user',
        preferredLang: user.preferredLang === 'en' ? 'en' : 'vi',
        readingMode: user.readingMode === 'academic' ? 'academic' : 'psychology',
      },
    });
    attachSessionCookie(res, rawToken, req);
    return res;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Không thể đăng nhập lúc này.' }, { status: 500 });
  }
}
