import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from './password.ts';

describe('PostgreSQL self-hosted password & HMAC session helpers', () => {
  it('hashes and verifies passwords with unique random salts via crypto.scrypt', async () => {
    const h1 = await hashPassword('MinhKinh#2026');
    const h2 = await hashPassword('MinhKinh#2026');
    assert.notEqual(h1, h2, 'each hash must use a fresh random salt');
    assert.ok(h1.startsWith('scrypt$16384$8$1$'));
    assert.equal(await verifyPassword('MinhKinh#2026', h1), true);
    assert.equal(await verifyPassword('MinhKinh#2026', h2), true);
    assert.equal(await verifyPassword('WrongPass#2026', h1), false);
    assert.equal(await verifyPassword('', h1), false);
    assert.equal(await verifyPassword('MinhKinh#2026', null), false);
    assert.equal(await verifyPassword('MinhKinh#2026', 'malformed$hash'), false);
  });

  it('generates opaque tokens and hashes them deterministically with HMAC-SHA256', () => {
    const t1 = generateSessionToken();
    const t2 = generateSessionToken();
    assert.notEqual(t1, t2);
    assert.ok(t1.length >= 40);

    const macA1 = hashSessionToken(t1, 'secret-alpha-0123456789');
    const macA2 = hashSessionToken(t1, 'secret-alpha-0123456789');
    const macB = hashSessionToken(t1, 'secret-beta-0123456789');

    assert.equal(macA1, macA2);
    assert.equal(macA1.length, 64);
    assert.notEqual(macA1, macB, 'HMAC must depend on AUTH_SECRET');
  });
});
