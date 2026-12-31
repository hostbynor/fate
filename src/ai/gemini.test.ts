import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import {
  classifyGeminiKeyError,
  markGeminiKeyCooldown,
  parseGeminiApiKeys,
  resetGeminiKeyPoolStateForTests,
  selectOrderedGeminiKeys,
} from './gemini.ts';

describe('Gemini multi-key rotation', () => {
  beforeEach(() => {
    resetGeminiKeyPoolStateForTests();
  });

  it('parses comma/newline separated GEMINI_API_KEYS and deduplicates with GEMINI_API_KEY', () => {
    const keys = parseGeminiApiKeys({
      GEMINI_API_KEYS: 'AQ.key1, AQ.key2\nAIza.key3; "AIza.key4"',
      GEMINI_API_KEY: 'AIza.key4',
    });
    assert.deepEqual(keys, ['AQ.key1', 'AQ.key2', 'AIza.key3', 'AIza.key4']);
  });

  it('rotates keys in round-robin order across calls', () => {
    const pool = ['k1', 'k2', 'k3', 'k4'];
    assert.deepEqual(selectOrderedGeminiKeys(pool, 1000), ['k1', 'k2', 'k3', 'k4']);
    assert.deepEqual(selectOrderedGeminiKeys(pool, 1000), ['k2', 'k3', 'k4', 'k1']);
    assert.deepEqual(selectOrderedGeminiKeys(pool, 1000), ['k3', 'k4', 'k1', 'k2']);
  });

  it('skips keys on cooldown after 402/429 errors and restores them once cooldown expires', () => {
    const pool = ['k1', 'k2', 'k3'];
    markGeminiKeyCooldown('k2', 60_000, 1000);
    assert.deepEqual(selectOrderedGeminiKeys(pool, 2000), ['k1', 'k3']);
    // Once cooldown passes, k2 is back in rotation
    const afterExpiry = selectOrderedGeminiKeys(pool, 62_000);
    assert.equal(afterExpiry.length, 3);
    assert.ok(afterExpiry.includes('k2'));
  });

  it('classifies 402, 429, 503, and 404 errors accurately', () => {
    assert.equal(classifyGeminiKeyError(new Error('HTTP 402 prepayment credits depleted')), 'billing_or_auth');
    assert.equal(classifyGeminiKeyError(new Error('429 RESOURCE_EXHAUSTED')), 'rate_limit');
    assert.equal(classifyGeminiKeyError(new Error('503 UNAVAILABLE high demand')), 'transient');
    assert.equal(classifyGeminiKeyError(new Error('404 NOT_FOUND model no longer available')), 'model_unavailable');
  });
});
