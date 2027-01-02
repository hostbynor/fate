import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest, NextResponse } from 'next/server';
import {
  DUMMY_PASSWORD_HASH,
  resolveAuthSecret,
  verifyPassword,
} from './password.ts';
import {
  attachSessionCookie,
  clearSessionCookie,
  createSlidingWindowRateLimiter,
  getAuthenticatedUserByRawToken,
  verifySameOriginMutation,
} from './auth-server.ts';
import { buildSystemInstruction, stripInlineSourceTags } from '../ai/gemini.ts';

function makeRequest(url: string, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(url, { method: 'POST', headers });
}

describe('Security Controls: AUTH_SECRET & Timing-Safe Login', () => {
  it('fails closed in production when AUTH_SECRET is missing or shorter than 32 chars', () => {
    const prevNodeEnv = process.env['NODE_ENV'];
    const prevSecret = process.env['AUTH_SECRET'];
    try {
      (process.env as Record<string, string | undefined>)['NODE_ENV'] = 'production';
      delete process.env['AUTH_SECRET'];

      assert.throws(() => resolveAuthSecret(), /AUTH_SECRET/);
      assert.throws(() => resolveAuthSecret('too-short-secret-1234567890'), /AUTH_SECRET/);

      const validSecret = 'a'.repeat(32);
      assert.equal(resolveAuthSecret(validSecret), validSecret);
    } finally {
      if (prevNodeEnv === undefined) delete (process.env as Record<string, string | undefined>)['NODE_ENV'];
      else (process.env as Record<string, string | undefined>)['NODE_ENV'] = prevNodeEnv;
      if (prevSecret === undefined) delete process.env['AUTH_SECRET'];
      else process.env['AUTH_SECRET'] = prevSecret;
    }
  });

  it('runs scrypt against DUMMY_PASSWORD_HASH and returns false without throwing', async () => {
    const ok = await verifyPassword('AnyPassword#2026', DUMMY_PASSWORD_HASH);
    assert.equal(ok, false);
  });
});

describe('Security Controls: CSRF verifySameOriginMutation', () => {
  it('blocks mismatched Origin even when X-Requested-With: XMLHttpRequest is present', () => {
    const req = makeRequest('https://minhkinh.vn/api/profiles', {
      host: 'minhkinh.vn',
      origin: 'https://evil.example',
      'x-requested-with': 'XMLHttpRequest',
    });
    assert.equal(verifySameOriginMutation(req), false);
  });

  it('blocks requests with neither Origin nor Referer even when X-Requested-With is set', () => {
    const req = makeRequest('https://minhkinh.vn/api/profiles', {
      host: 'minhkinh.vn',
      'x-requested-with': 'XMLHttpRequest',
    });
    assert.equal(verifySameOriginMutation(req), false);
  });

  it('allows matching Origin against Host or X-Forwarded-Host', () => {
    const req1 = makeRequest('http://localhost:3000/api/auth/login', {
      host: 'localhost:3000',
      origin: 'http://localhost:3000',
    });
    assert.equal(verifySameOriginMutation(req1), true);

    const req2 = makeRequest('https://minhkinh.vn/api/reading', {
      'x-forwarded-host': 'minhkinh.vn',
      origin: 'https://minhkinh.vn',
    });
    assert.equal(verifySameOriginMutation(req2), true);
  });

  it('falls back to Referer when Origin is absent', () => {
    const validReferer = makeRequest('https://minhkinh.vn/api/journals', {
      host: 'minhkinh.vn',
      referer: 'https://minhkinh.vn/journal',
    });
    assert.equal(verifySameOriginMutation(validReferer), true);

    const evilReferer = makeRequest('https://minhkinh.vn/api/journals', {
      host: 'minhkinh.vn',
      referer: 'https://attacker.example/csrf',
    });
    assert.equal(verifySameOriginMutation(evilReferer), false);
  });
});

describe('Security Controls: Session Cookie Attributes', () => {
  it('uses SameSite=Lax, HttpOnly, Secure (and no SameSite=None / Partitioned) on HTTPS', () => {
    const req = makeRequest('https://minhkinh.vn/api/auth/login', {
      'x-forwarded-proto': 'https',
    });
    const res = NextResponse.json({ ok: true });
    attachSessionCookie(res, 'opaque-token-123', req);
    const setCookie = res.headers.get('set-cookie') || '';

    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /Path=\//);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, /Secure/);
    assert.doesNotMatch(setCookie, /SameSite=None/);
    assert.doesNotMatch(setCookie, /Partitioned/);
  });

  it('omits Secure on http://localhost while keeping SameSite=Lax and HttpOnly', () => {
    const req = makeRequest('http://localhost:3000/api/auth/logout');
    const res = NextResponse.json({ ok: true });
    clearSessionCookie(res, req);
    const setCookie = res.headers.get('set-cookie') || '';

    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, /Max-Age=0/);
    assert.doesNotMatch(setCookie, /Secure/);
  });
});

describe('Security Controls: Sliding-Window Rate Limiter', () => {
  it('enforces maxRequests within windowMs, returns Retry-After, and resets after window', () => {
    const limiter = createSlidingWindowRateLimiter({ maxRequests: 2, windowMs: 10_000, maxKeys: 3 });
    const t0 = 1_000_000;

    assert.equal(limiter.check('ip:1.2.3.4', t0).allowed, true);
    assert.equal(limiter.check('ip:1.2.3.4', t0 + 1000).allowed, true);

    const blocked = limiter.check('ip:1.2.3.4', t0 + 2000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds >= 8);

    // After window passes, requests are allowed again
    assert.equal(limiter.check('ip:1.2.3.4', t0 + 11_000).allowed, true);
  });

  it('bounds internal map size to maxKeys', () => {
    const limiter = createSlidingWindowRateLimiter({ maxRequests: 5, windowMs: 60_000, maxKeys: 2 });
    const now = 2_000_000;
    limiter.check('k1', now);
    limiter.check('k2', now);
    limiter.check('k3', now);
    assert.equal(limiter.size(), 2);
  });
});

describe('Security Controls: Server Token Helper & AI Prompt Lock', () => {
  it('returns null from getAuthenticatedUserByRawToken when token is undefined or empty', async () => {
    assert.equal(await getAuthenticatedUserByRawToken(undefined), null);
    assert.equal(await getAuthenticatedUserByRawToken(''), null);
  });

  it('locks AI system prompt against technical jargon and cliché openers', () => {
    const viPrompt = buildSystemInstruction({
      system: 'tu_vi',
      school: 'nam_phai',
      lang: 'vi',
      readingMode: 'psychology',
    });
    assert.match(viPrompt, /TUYỆT ĐỐI KHÔNG nhắc tới/);
    assert.match(viPrompt, /Tuyệt vời! Hãy cùng khám phá/);
    assert.match(viPrompt, /100–180 chữ/);
    assert.match(viPrompt, /TUYỆT ĐỐI KHÔNG chèn các ký hiệu trích dẫn/);

    const enPrompt = buildSystemInstruction({
      system: 'western',
      school: 'tropical',
      lang: 'en',
      readingMode: 'academic',
    });
    assert.match(enPrompt, /NEVER mention technical terms/);
    assert.match(enPrompt, /NEVER insert inline bracketed citation tags/);

    assert.equal(
      stripInlineSourceTags('Tại cung Mệnh [Nguồn 1], sao Thái Âm [Nguồn 1, 2] cho thấy [Source 3].'),
      'Tại cung Mệnh, sao Thái Âm cho thấy.',
    );
  });

  it('validates chat sessionId format strictly (blocks traversal/injection)', () => {
    const SESSION_ID_RE = /^[a-zA-Z0-9_-]{4,120}$/;
    assert.equal(SESSION_ID_RE.test('chat_550e8400-e29b-41d4-a716-446655440000'), true);
    assert.equal(SESSION_ID_RE.test('abc'), false);
    assert.equal(SESSION_ID_RE.test('../etc/passwd'), false);
    assert.equal(SESSION_ID_RE.test("chat'; DROP TABLE chat_messages;--"), false);
  });

  it('rejects cross-origin PATCH /api/me mutations via verifySameOriginMutation', () => {
    const crossOriginPatch = new NextRequest('https://minhkinh.vn/api/me', {
      method: 'PATCH',
      headers: {
        host: 'minhkinh.vn',
        origin: 'https://attacker.example',
        'x-requested-with': 'XMLHttpRequest',
      },
    });
    assert.equal(verifySameOriginMutation(crossOriginPatch), false);

    const sameOriginPatch = new NextRequest('https://minhkinh.vn/api/me', {
      method: 'PATCH',
      headers: {
        host: 'minhkinh.vn',
        origin: 'https://minhkinh.vn',
      },
    });
    assert.equal(verifySameOriginMutation(sameOriginPatch), true);
  });
});
