import crypto from 'node:crypto';

function scryptDerive(
  password: string,
  salt: string,
  keylen: number,
  options: crypto.ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const FALLBACK_DEV_SECRET = 'minhkinh-dev-session-hmac-secret-set-AUTH_SECRET-in-production';

// Valid precomputed scrypt hash (N=16384, r=8, p=1) used to equalize login timing when a user does not exist.
export const DUMMY_PASSWORD_HASH =
  'scrypt$16384$8$1$00112233445566778899aabbccddeeff$' +
  '0000000000000000000000000000000000000000000000000000000000000000' +
  '0000000000000000000000000000000000000000000000000000000000000000';

export function resolveAuthSecret(override?: string): string {
  const secret = (override ?? process.env['AUTH_SECRET'] ?? '').trim();
  if (secret.length >= 32) return secret;
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('AUTH_SECRET must be configured and at least 32 characters in production.');
  }
  if (secret.length >= 16) return secret;
  return FALLBACK_DEV_SECRET;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scryptDerive(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string | null | undefined): Promise<boolean> {
  if (!storedHash || !password) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;

  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = parts[4];
  const expectedHex = parts[5];

  if (!Number.isFinite(n) || !Number.isFinite(r) || !Number.isFinite(p) || !salt || !expectedHex) {
    return false;
  }

  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const derived = await scryptDerive(password, salt, expectedBuf.length, {
      N: n,
      r,
      p,
    });

    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashSessionToken(rawToken: string, secretOverride?: string): string {
  return crypto
    .createHmac('sha256', resolveAuthSecret(secretOverride))
    .update(rawToken)
    .digest('hex');
}
