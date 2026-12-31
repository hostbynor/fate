import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { db } from '../../../../../src/db/index.ts';
import { users } from '../../../../../src/db/schema.ts';
import {
  attachSessionCookie,
  createSessionForUser,
  isConfiguredAdminEmail,
  normalizeEmail,
} from '../../../../../src/lib/auth-server.ts';
import {
  OIDC_ID_TOKEN_COOKIE_NAME,
  OIDC_SESSION_TTL_SECONDS,
  OIDC_TX_COOKIE_NAME,
  attachCookie,
  buildSafePopupResponse,
  exchangeCodeForOidcUser,
  isHttpsReq,
  isOidcEnabled,
  sanitizeReturnTo,
  verifyOidcTx,
} from '../../../../../src/lib/oidc.ts';

function getPublicOrigin(req: NextRequest): string {
  const configured = (process.env['APP_URL'] || '').trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // Fall through to forwarded headers
    }
  }
  const forwardedHost = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '')
    .split(',')[0]
    .trim();
  if (forwardedHost) {
    const forwardedProto = (req.headers.get('x-forwarded-proto') || '').split(',')[0].trim();
    const proto = forwardedProto || (req.nextUrl.protocol.replace(':', '') || 'https');
    try {
      return new URL(`${proto}://${forwardedHost}`).origin;
    } catch {
      // Fall through to req.url
    }
  }
  return new URL(req.url).origin;
}

function clearTxCookie(res: NextResponse | Response, secure: boolean) {
  const parts = [`${OIDC_TX_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0', 'SameSite=Lax'];
  if (secure) parts.push('Secure');
  res.headers.append('Set-Cookie', parts.join('; '));
}

export async function GET(req: NextRequest) {
  if (!isOidcEnabled()) {
    return NextResponse.json({ error: 'OIDC SSO is not enabled.' }, { status: 404 });
  }

  const secure = isHttpsReq(req);
  const origin = getPublicOrigin(req);
  const rawTx = req.cookies.get(OIDC_TX_COOKIE_NAME)?.value;
  const tx = verifyOidcTx(rawTx);
  const isPopup = Boolean(tx?.popup);

  const errorParam = req.nextUrl.searchParams.get('error');
  if (errorParam) {
    const resp = isPopup
      ? buildSafePopupResponse({ type: 'hostbynor-sso-error', error: errorParam })
      : NextResponse.redirect(new URL('/?sso_error=cancelled', origin), 302);
    clearTxCookie(resp, secure);
    return resp;
  }

  const code = req.nextUrl.searchParams.get('code') || '';
  const state = req.nextUrl.searchParams.get('state') || '';
  if (!tx || !code || !state || tx.state !== state) {
    const resp = isPopup
      ? buildSafePopupResponse({ type: 'hostbynor-sso-error', error: 'invalid_state' })
      : NextResponse.redirect(new URL('/?sso_error=invalid_state', origin), 302);
    clearTxCookie(resp, secure);
    return resp;
  }

  try {
    const claims = await exchangeCodeForOidcUser(code, tx);
    const normalizedEmail = normalizeEmail(claims.email);
    const isAdmin = isConfiguredAdminEmail(normalizedEmail);

    // Strictly identify OIDC user by oidc_sub (never merge existing local account by username)
    let [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.oidcSub, claims.sub))
      .limit(1);

    if (!userRow) {
      const uid = `oidc_${crypto.randomUUID()}`;
      // Ensure unique email if a legacy local account already holds the same email
      let emailToStore = normalizedEmail;
      const emailCollision = await db
        .select({ id: users.id })
        .from(users)
        .where(sql`lower(${users.email}) = ${normalizedEmail}`)
        .limit(1);
      if (emailCollision.length > 0) {
        const suffix = crypto.randomBytes(4).toString('hex');
        const [localPart, domainPart] = normalizedEmail.split('@');
        emailToStore = domainPart
          ? `${localPart}+${suffix}@${domainPart}`
          : `${normalizedEmail}.${suffix}@oidc.hostbynor.local`;
      }

      const [created] = await db
        .insert(users)
        .values({
          uid,
          oidcSub: claims.sub,
          email: emailToStore,
          passwordHash: null,
          displayName: claims.displayName,
          role: isAdmin ? 'admin' : 'user',
        })
        .returning();
      userRow = created;
    } else if (
      (isAdmin && userRow.role !== 'admin') ||
      (claims.displayName && claims.displayName !== userRow.displayName)
    ) {
      const [updated] = await db
        .update(users)
        .set({
          role: isAdmin ? 'admin' : userRow.role,
          displayName: claims.displayName || userRow.displayName,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userRow.id))
        .returning();
      if (updated) userRow = updated;
    }

    const rawSessionToken = await createSessionForUser(userRow.id, {
      oidcSid: claims.sid,
      ttlSeconds: OIDC_SESSION_TTL_SECONDS,
    });

    const returnTo = sanitizeReturnTo(tx.returnTo);
    const resp = isPopup
      ? buildSafePopupResponse({ type: 'hostbynor-sso-success', returnTo })
      : NextResponse.redirect(new URL(returnTo, origin), 302);

    clearTxCookie(resp, secure);
    if (resp instanceof NextResponse) {
      attachSessionCookie(resp, rawSessionToken, req, OIDC_SESSION_TTL_SECONDS);
      attachCookie(resp, OIDC_ID_TOKEN_COOKIE_NAME, claims.idToken, OIDC_SESSION_TTL_SECONDS, secure, '/api/auth');
    } else {
      const sessionCookie = [
        `minhkinh_session=${encodeURIComponent(rawSessionToken)}`,
        'Path=/',
        'HttpOnly',
        `Max-Age=${OIDC_SESSION_TTL_SECONDS}`,
        'SameSite=Lax',
        ...(secure ? ['Secure'] : []),
      ].join('; ');
      const idTokenCookie = [
        `${OIDC_ID_TOKEN_COOKIE_NAME}=${encodeURIComponent(claims.idToken)}`,
        'Path=/api/auth',
        'HttpOnly',
        `Max-Age=${OIDC_SESSION_TTL_SECONDS}`,
        'SameSite=Lax',
        ...(secure ? ['Secure'] : []),
      ].join('; ');
      resp.headers.append('Set-Cookie', sessionCookie);
      resp.headers.append('Set-Cookie', idTokenCookie);
    }

    return resp;
  } catch (err) {
    console.error('OIDC callback failed:', err);
    const resp = isPopup
      ? buildSafePopupResponse({ type: 'hostbynor-sso-error', error: 'callback_failed' })
      : NextResponse.redirect(new URL('/?sso_error=callback_failed', origin), 302);
    clearTxCookie(resp, secure);
    return resp;
  }
}
