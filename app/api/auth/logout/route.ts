import { NextRequest, NextResponse } from 'next/server';
import {
  clearSessionCookie,
  revokeSessionFromRequest,
  verifySameOriginMutation,
} from '../../../../src/lib/auth-server.ts';
import {
  OIDC_ID_TOKEN_COOKIE_NAME,
  attachCookie,
  buildOidcLogoutUrl,
  isHttpsReq,
  isOidcEnabled,
} from '../../../../src/lib/oidc.ts';

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const idTokenHint = req.cookies.get(OIDC_ID_TOKEN_COOKIE_NAME)?.value;
  await revokeSessionFromRequest(req);

  const logoutUrl = isOidcEnabled() ? await buildOidcLogoutUrl(idTokenHint) : null;
  const res = NextResponse.json(
    { ok: true, ...(logoutUrl ? { logoutUrl } : {}) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
  clearSessionCookie(res, req);
  const secure = isHttpsReq(req);
  attachCookie(res, OIDC_ID_TOKEN_COOKIE_NAME, '', 0, secure, '/api/auth');
  attachCookie(res, OIDC_ID_TOKEN_COOKIE_NAME, '', 0, secure, '/');
  return res;
}
