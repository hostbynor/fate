import crypto from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { resolveAuthSecret } from './password.ts';

export const OIDC_TX_COOKIE_NAME = 'minhkinh_oidc_tx';
export const OIDC_ID_TOKEN_COOKIE_NAME = 'minhkinh_id_token';
export const OIDC_SESSION_TTL_SECONDS = 60 * 60 * 24; // 24h synced with id_token cookie

interface OidcDiscoveryDoc {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  jwks_uri: string;
  end_session_endpoint?: string;
}

export interface OidcTxState {
  state: string;
  nonce: string;
  codeVerifier: string;
  returnTo: string;
  popup: boolean;
  exp: number;
}

export interface OidcUserClaims {
  sub: string;
  sid?: string;
  email: string;
  displayName: string;
  idToken: string;
}

export interface BackchannelLogoutClaims {
  sid?: string;
  sub?: string;
}

const BACKCHANNEL_LOGOUT_EVENT = 'http://schemas.openid.net/event/backchannel-logout';

let cachedDiscovery: { issuer: string; doc: OidcDiscoveryDoc; fetchedAt: number } | null = null;
let cachedJwks: { uri: string; jwks: ReturnType<typeof createRemoteJWKSet> } | null = null;

export function getOidcConfig() {
  const issuer = (process.env['OIDC_ISSUER_URL'] || '').trim().replace(/\/+$/, '');
  const clientId = (process.env['OIDC_CLIENT_ID'] || '').trim();
  const clientSecret = (process.env['OIDC_CLIENT_SECRET'] || '').trim();
  const redirectUri = (process.env['OIDC_REDIRECT_URI'] || '').trim();
  const postLogoutUri = (process.env['OIDC_POST_LOGOUT_URI'] || '').trim();
  return { issuer, clientId, clientSecret, redirectUri, postLogoutUri };
}

export function isOidcEnabled(): boolean {
  const cfg = getOidcConfig();
  return Boolean(cfg.issuer && cfg.clientId && cfg.clientSecret && cfg.redirectUri);
}

export function sanitizeReturnTo(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/';
  if (trimmed.includes('\\') || /[\u0000-\u001f\u007f<>]/.test(trimmed)) return '/';
  try {
    const parsed = new URL(trimmed, 'https://invalid.local');
    if (parsed.origin !== 'https://invalid.local') return '/';
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/';
  }
}

function toBase64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function fromBase64Url(input: string): string {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  return Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8');
}

function deriveOidcTxKey(): string {
  return crypto.createHmac('sha256', resolveAuthSecret()).update('fate:oidc_tx').digest('hex');
}

export function signOidcTx(payload: OidcTxState): string {
  const key = deriveOidcTxKey();
  const data = toBase64Url(JSON.stringify(payload));
  const sig = toBase64Url(crypto.createHmac('sha256', key).update(data).digest());
  return `${data}.${sig}`;
}

export function verifyOidcTx(token: string | undefined): OidcTxState | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;
  const key = deriveOidcTxKey();
  const expected = toBase64Url(crypto.createHmac('sha256', key).update(data).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(data)) as OidcTxState;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = toBase64Url(crypto.randomBytes(32));
  const codeChallenge = toBase64Url(crypto.createHash('sha256').update(codeVerifier).digest());
  return { codeVerifier, codeChallenge };
}

export function generateRandomToken(bytes = 24): string {
  return toBase64Url(crypto.randomBytes(bytes));
}

export async function getOidcDiscovery(): Promise<OidcDiscoveryDoc> {
  const { issuer } = getOidcConfig();
  if (!issuer) {
    throw new Error('OIDC_ISSUER_URL is not configured.');
  }
  const now = Date.now();
  if (cachedDiscovery && cachedDiscovery.issuer === issuer && now - cachedDiscovery.fetchedAt < 10 * 60 * 1000) {
    return cachedDiscovery.doc;
  }
  const res = await fetch(`${issuer}/.well-known/openid-configuration`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`OIDC discovery failed with HTTP ${res.status}`);
  }
  const doc = (await res.json()) as OidcDiscoveryDoc;
  if (!doc.authorization_endpoint || !doc.token_endpoint || !doc.jwks_uri) {
    throw new Error('OIDC discovery document is missing required endpoints.');
  }
  cachedDiscovery = { issuer, doc, fetchedAt: now };
  return doc;
}

function getJwks(jwksUri: string) {
  if (cachedJwks && cachedJwks.uri === jwksUri) {
    return cachedJwks.jwks;
  }
  const jwks = createRemoteJWKSet(new URL(jwksUri));
  cachedJwks = { uri: jwksUri, jwks };
  return jwks;
}

export async function exchangeCodeForOidcUser(
  code: string,
  tx: OidcTxState,
): Promise<OidcUserClaims> {
  const cfg = getOidcConfig();
  const doc = await getOidcDiscovery();

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: cfg.redirectUri,
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    code_verifier: tx.codeVerifier,
  });

  const tokenRes = await fetch(doc.token_endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: body.toString(),
  });

  if (!tokenRes.ok) {
    throw new Error(`OIDC token exchange failed (${tokenRes.status})`);
  }

  const tokenJson = (await tokenRes.json()) as { id_token?: string };
  if (!tokenJson.id_token) {
    throw new Error('OIDC token response did not include id_token.');
  }

  const jwks = getJwks(doc.jwks_uri);
  const { payload } = await jwtVerify(tokenJson.id_token, jwks, {
    issuer: doc.issuer,
    audience: cfg.clientId,
  });

  if (payload.nonce !== tx.nonce) {
    throw new Error('OIDC nonce mismatch.');
  }

  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  if (!sub) {
    throw new Error('OIDC id_token missing sub claim.');
  }

  const rawEmail = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const preferredUsername =
    typeof payload.preferred_username === 'string' ? payload.preferred_username.trim() : '';
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email = rawEmail || `${sub}@oidc.hostbynor.local`;
  const displayName = name || preferredUsername || email.split('@')[0] || 'User';
  const sid = typeof payload.sid === 'string' && payload.sid.trim() ? payload.sid.trim() : undefined;

  return {
    sub,
    sid,
    email,
    displayName,
    idToken: tokenJson.id_token,
  };
}

export async function verifyBackchannelLogoutToken(
  logoutToken: string,
): Promise<BackchannelLogoutClaims> {
  const cfg = getOidcConfig();
  const doc = await getOidcDiscovery();
  const jwks = getJwks(doc.jwks_uri);

  const { payload } = await jwtVerify(logoutToken, jwks, {
    issuer: doc.issuer,
    audience: cfg.clientId,
  });

  if ('nonce' in payload && payload.nonce !== undefined) {
    throw new Error('Invalid logout_token: nonce must not be present.');
  }

  const events = payload.events as Record<string, unknown> | undefined;
  if (!events || typeof events !== 'object' || !(BACKCHANNEL_LOGOUT_EVENT in events)) {
    throw new Error('Invalid logout_token: missing backchannel-logout event.');
  }

  const sid = typeof payload.sid === 'string' && payload.sid.trim() ? payload.sid.trim() : undefined;
  const sub = typeof payload.sub === 'string' && payload.sub.trim() ? payload.sub.trim() : undefined;
  if (!sid && !sub) {
    throw new Error('Invalid logout_token: missing both sid and sub.');
  }

  return { sid, sub };
}

export function isClusterInternalBackchannelRequest(req: NextRequest): boolean {
  const externalProxyHeaders = [
    'cf-connecting-ip',
    'x-forwarded-for',
    'x-forwarded-host',
    'x-real-ip',
    'forwarded',
  ];
  for (const h of externalProxyHeaders) {
    if (req.headers.get(h)) return false;
  }

  const hostHeader = (req.headers.get('host') || '').trim().toLowerCase().split(':')[0];
  if (!hostHeader) return false;
  if (
    hostHeader === 'localhost' ||
    hostHeader === '127.0.0.1' ||
    hostHeader.endsWith('.svc.cluster.local') ||
    hostHeader === 'fate'
  ) {
    return true;
  }
  const parts = hostHeader.split('.').map(Number);
  if (parts.length === 4 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    const [a, b] = parts;
    if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
      return true;
    }
  }
  return false;
}

export async function buildOidcLogoutUrl(idTokenHint?: string): Promise<string | null> {
  if (!isOidcEnabled()) return null;
  try {
    const cfg = getOidcConfig();
    const doc = await getOidcDiscovery();
    if (!doc.end_session_endpoint) return null;
    const url = new URL(doc.end_session_endpoint);
    if (cfg.postLogoutUri) {
      url.searchParams.set('post_logout_redirect_uri', cfg.postLogoutUri);
    }
    if (idTokenHint) {
      url.searchParams.set('id_token_hint', idTokenHint);
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function attachCookie(
  res: NextResponse,
  name: string,
  value: string,
  maxAgeSeconds: number,
  secure: boolean,
): void {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  res.headers.append('Set-Cookie', parts.join('; '));
}

export function isHttpsReq(req: NextRequest): boolean {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return req.nextUrl.protocol === 'https:';
}

export function buildSafePopupResponse(payload: Record<string, unknown>): Response {
  const safeJson = JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>HostByNor SSO</title></head><body><script>(function(){var msg=${safeJson};try{if(typeof BroadcastChannel!=='undefined'){var bc=new BroadcastChannel('hostbynor-sso');bc.postMessage(msg);bc.close();}}catch(e){}try{if(window.opener&&!window.opener.closed){window.opener.postMessage(msg,window.location.origin);}}catch(e){}try{window.close();}catch(e){}})();</script></body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'",
    },
  });
}
