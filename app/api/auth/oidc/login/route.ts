import { NextRequest, NextResponse } from 'next/server';
import {
  OIDC_TX_COOKIE_NAME,
  attachCookie,
  generatePkcePair,
  generateRandomToken,
  getOidcConfig,
  getOidcDiscovery,
  isHttpsReq,
  isOidcEnabled,
  sanitizeReturnTo,
  signOidcTx,
} from '../../../../../src/lib/oidc.ts';

export async function GET(req: NextRequest) {
  if (!isOidcEnabled()) {
    return NextResponse.json({ error: 'OIDC SSO is not enabled.' }, { status: 404 });
  }

  try {
    const cfg = getOidcConfig();
    const doc = await getOidcDiscovery();

    const returnTo = sanitizeReturnTo(req.nextUrl.searchParams.get('returnTo'));
    const popup = req.nextUrl.searchParams.get('popup') === '1';
    const state = generateRandomToken(24);
    const nonce = generateRandomToken(24);
    const { codeVerifier, codeChallenge } = generatePkcePair();

    const txCookie = signOidcTx({
      state,
      nonce,
      codeVerifier,
      returnTo,
      popup,
      exp: Date.now() + 10 * 60 * 1000,
    });

    const authUrl = new URL(doc.authorization_endpoint);
    authUrl.searchParams.set('client_id', cfg.clientId);
    authUrl.searchParams.set('redirect_uri', cfg.redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid profile email');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('nonce', nonce);
    authUrl.searchParams.set('code_challenge', codeChallenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    if (popup) {
      authUrl.searchParams.set('display', 'popup');
    }

    const res = NextResponse.redirect(authUrl.toString(), 302);
    res.headers.set('Cache-Control', 'no-store');
    attachCookie(res, OIDC_TX_COOKIE_NAME, txCookie, 600, isHttpsReq(req));
    return res;
  } catch (err) {
    console.error('OIDC login init failed:', err);
    return NextResponse.json({ error: 'Unable to start SSO login.' }, { status: 502 });
  }
}
