import { NextRequest, NextResponse } from 'next/server';
import { and, eq, gt, isNotNull } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { sessions, users } from '../db/schema.ts';
import { generateSessionToken, hashSessionToken } from './password.ts';

export const SESSION_COOKIE_NAME = 'minhkinh_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface AuthenticatedAppUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: 'user' | 'admin';
  preferredLang: 'vi' | 'en';
  readingMode: 'psychology' | 'academic';
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isConfiguredAdminEmail(email: string): boolean {
  const configured = (process.env['ADMIN_EMAIL'] || '').trim().toLowerCase();
  if (!configured) return false;
  return normalizeEmail(email) === configured;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export function createSlidingWindowRateLimiter(options: {
  maxRequests: number;
  windowMs: number;
  maxKeys?: number;
}) {
  const { maxRequests, windowMs, maxKeys = 5000 } = options;
  const buckets = new Map<string, number[]>();

  function pruneExpired(now: number): void {
    const cutoff = now - windowMs;
    for (const [key, timestamps] of buckets) {
      const active = timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        buckets.delete(key);
      } else if (active.length !== timestamps.length) {
        buckets.set(key, active);
      }
    }
  }

  return {
    check(key: string, now = Date.now()): RateLimitResult {
      const cutoff = now - windowMs;
      const existing = buckets.get(key) ?? [];
      const active = existing.filter((t) => t > cutoff);

      if (active.length >= maxRequests) {
        const oldestActive = active[0];
        const retryAfterMs = Math.max(1000, oldestActive + windowMs - now);
        buckets.set(key, active);
        return {
          allowed: false,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
          remaining: 0,
        };
      }

      if (!buckets.has(key) && buckets.size >= maxKeys) {
        pruneExpired(now);
        if (buckets.size >= maxKeys) {
          const oldestKey = buckets.keys().next().value;
          if (oldestKey !== undefined) {
            buckets.delete(oldestKey);
          }
        }
      }

      active.push(now);
      buckets.set(key, active);
      return {
        allowed: true,
        retryAfterSeconds: 0,
        remaining: Math.max(0, maxRequests - active.length),
      };
    },
    size(): number {
      return buckets.size;
    },
    clear(): void {
      buckets.clear();
    },
  };
}

export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

export async function hasAnyInternalAdmin(): Promise<boolean> {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.role, 'admin'), isNotNull(users.passwordHash)))
    .limit(1);
  return existing.length > 0;
}

export async function shouldGrantAdminOnRegister(email: string): Promise<boolean> {
  if (isConfiguredAdminEmail(email)) return true;
  return !(await hasAnyInternalAdmin());
}

export function verifySameOriginMutation(req: NextRequest): boolean {
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();

  let appOrigin: string | null = null;
  const appUrl = (process.env['APP_URL'] || '').trim();
  if (appUrl) {
    try {
      appOrigin = new URL(appUrl).origin.toLowerCase();
    } catch {
      appOrigin = null;
    }
  }

  const isTrustedSource = (rawUrl: string): boolean => {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return false;
      }
      if (host && parsed.host.toLowerCase() === host) {
        return true;
      }
      if (appOrigin && parsed.origin.toLowerCase() === appOrigin) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const origin = req.headers.get('origin');
  if (origin) {
    return isTrustedSource(origin);
  }

  const referer = req.headers.get('referer');
  if (referer) {
    return isTrustedSource(referer);
  }

  return false;
}

function isHttpsRequest(req: NextRequest): boolean {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return req.nextUrl.protocol === 'https:';
}

export function attachSessionCookie(
  res: NextResponse,
  rawToken: string,
  req: NextRequest,
  maxAgeSeconds = SESSION_TTL_SECONDS,
): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
    'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure');
  }
  res.headers.append('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: NextResponse, req: NextRequest): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure');
  }
  res.headers.append('Set-Cookie', parts.join('; '));
}

export async function createSessionForUser(
  userId: number,
  options?: { oidcSid?: string; ttlSeconds?: number },
): Promise<string> {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const ttl = options?.ttlSeconds ?? SESSION_TTL_SECONDS;
  const expiresAt = new Date(Date.now() + ttl * 1000);

  await db.insert(sessions).values({
    userId,
    tokenHash,
    oidcSid: options?.oidcSid ?? null,
    expiresAt,
  });

  return rawToken;
}

export async function revokeSessionFromRequest(req: NextRequest): Promise<void> {
  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return;
  try {
    const tokenHash = hashSessionToken(rawToken);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  } catch (err) {
    console.error('Failed to revoke session:', err);
  }
}

export async function getAuthenticatedUserByRawToken(
  rawToken: string | undefined,
): Promise<AuthenticatedAppUser | null> {
  if (!rawToken) return null;

  try {
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        preferredLang: users.preferredLang,
        readingMode: users.readingMode,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
      .limit(1);

    if (rows.length === 0) return null;

    const row = rows[0];
    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      displayName: row.displayName,
      role: row.role === 'admin' ? 'admin' : 'user',
      preferredLang: row.preferredLang === 'en' ? 'en' : 'vi',
      readingMode: row.readingMode === 'academic' ? 'academic' : 'psychology',
    };
  } catch (err) {
    console.error('Session lookup failed:', err);
    return null;
  }
}

export async function requireAuthenticatedUser(
  req: NextRequest,
): Promise<AuthenticatedAppUser | null> {
  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return getAuthenticatedUserByRawToken(rawToken);
}
