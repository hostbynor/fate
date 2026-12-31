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
const LOGOUT_JTI_TTL_MS = 10 * 60 * 1000;
const LOGOUT_JTI_MAX_ENTRIES = 2000;
const seenLogoutJtis = new Map<string, number>();

function recordLogoutJti(jti: string, expSeconds?: number): boolean {
  const now = Date.now();
  for (const [key, expiresAt] of seenLogoutJtis) {
    if (expiresAt <= now) {
      seenLogoutJtis.delete(key);
    }
  }
  if (seenLogoutJtis.has(jti)) {
    return false;
  }
  if (seenLogoutJtis.size >= LOGOUT_JTI_MAX_ENTRIES) {
    const oldestKey = seenLogoutJtis.keys().next().value;
    if (oldestKey !== undefined) seenLogoutJtis.delete(oldestKey);
  }
  const expiresAt =
    typeof expSeconds === 'number' && expSeconds * 1000 > now
      ? Math.min(expSeconds * 1000, now + LOGOUT_JTI_TTL_MS)
      : now + LOGOUT_JTI_TTL_MS;
  seenLogoutJtis.set(jti, expiresAt);
  return true;
}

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

  const jti = typeof payload.jti === 'string' ? payload.jti.trim() : '';
  if (jti && !recordLogoutJti(jti, payload.exp)) {
    throw new Error('Invalid logout_token: replayed jti.');
  }

  return { sid, sub };
}

function isLoopbackOrRfc1918Ip(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^::ffff:/, '');
  if (!ip) return false;
  if (ip === '::1' || ip === '127.0.0.1') return true;
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || !parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    return false;
  }
  const [a, b] = parts;
  return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

function isInternalHost(rawHost: string): boolean {
  const host = rawHost.trim().toLowerCase().replace(/^\[([^\]]+)\](?::\d+)?$/, '$1').split(':')[0];
  if (!host) return false;
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === 'fate' ||
    host.endsWith('.svc.cluster.local')
  ) {
    return true;
  }
  return isLoopbackOrRfc1918Ip(host);
}

export function isClusterInternalBackchannelRequest(req: NextRequest): boolean {
  if (req.headers.get('cf-connecting-ip') || req.headers.get('forwarded')) {
    return false;
  }

  const hostHeader = req.headers.get('host') || '';
  if (!isInternalHost(hostHeader)) {
    return false;
  }

  const forwardedHost = req.headers.get('x-forwarded-host');
  if (forwardedHost) {
    const hosts = forwardedHost.split(',').map((h) => h.trim()).filter(Boolean);
    if (hosts.length === 0 || !hosts.every((h) => isInternalHost(h))) {
      return false;
    }
  }

  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const ips = forwardedFor.split(',').map((ip) => ip.trim()).filter(Boolean);
    if (ips.length === 0 || !ips.every((ip) => isLoopbackOrRfc1918Ip(ip))) {
      return false;
    }
  }

  const realIp = req.headers.get('x-real-ip');
  if (realIp) {
    const ips = realIp.split(',').map((ip) => ip.trim()).filter(Boolean);
    if (ips.length === 0 || !ips.every((ip) => isLoopbackOrRfc1918Ip(ip))) {
      return false;
    }
  }

  return true;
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
  path = '/',
): void {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${path}`,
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

  const isSuccess = payload.type === 'hostbynor-sso-success';
  const statusText = isSuccess
    ? 'Đăng nhập HostByNor SSO thành công. Đang đóng cửa sổ...'
    : 'Đăng nhập HostByNor SSO không thành công. Bạn có thể đóng cửa sổ này.';

  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>HostByNor SSO</title></head><body style="font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#161210;color:#F2E9DC;padding:24px;text-align:center;"><p>${statusText}</p><script>(function(){var msg=${safeJson};try{if(typeof BroadcastChannel!=='undefined'){var bc=new BroadcastChannel('hostbynor-sso');bc.postMessage(msg);bc.close();}}catch(e){}try{if(window.opener&&!window.opener.closed){window.opener.postMessage(msg,window.location.origin);}}catch(e){}try{window.close();}catch(e){}if(msg&&msg.type==='hostbynor-sso-success'){setTimeout(function(){try{window.location.replace(msg.returnTo||'/');}catch(e){}},350);}})();</script></body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'",
    },
  });
}
