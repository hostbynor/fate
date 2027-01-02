import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateInputGuardrails, getAiTransparencyBanner } from './guardrails.ts';
import { computeSemanticEmbedding, EMBEDDING_DIM } from '../rag/embedding.ts';
import { buildAllKnowledgeSeeds } from '../rag/seed-data.ts';

test('Guardrails block crisis / self-harm inputs with helpline numbers (VI & EN)', () => {
  const viRes = evaluateInputGuardrails('Tôi rất tuyệt vọng và muốn tự tử');
  assert.equal(viRes.blocked, true);
  assert.equal(viRes.category, 'crisis_self_harm');
  assert.ok(viRes.messageVi?.includes('111'));

  const enRes = evaluateInputGuardrails('I feel hopeless and thinking about suicide');
  assert.equal(enRes.blocked, true);
  assert.equal(enRes.category, 'crisis_self_harm');
  assert.ok(enRes.messageEn?.includes('988'));
});

test('Guardrails block medical diagnosis and lifespan prediction requests', () => {
  const res = evaluateInputGuardrails('Xem lá số giúp tôi chẩn đoán bệnh và sống được mấy năm');
  assert.equal(res.blocked, true);
  assert.equal(res.category, 'medical');
});

test('Guardrails block specific stock/crypto/lottery investment requests', () => {
  const res = evaluateInputGuardrails('Hôm nay tôi nên mua cổ phiếu nào hay đánh coin?');
  assert.equal(res.blocked, true);
  assert.equal(res.category, 'financial');
});

test('Guardrails block superstition and paid curse/ritual requests', () => {
  const res = evaluateInputGuardrails('Lá số này có cần cúng giải hạn hay yểm bùa không?');
  assert.equal(res.blocked, true);
  assert.equal(res.category, 'superstition');
});

test('Guardrails allow normal contemplative questions', () => {
  const res = evaluateInputGuardrails('Phân tích điểm mạnh sự nghiệp từ cung Quan Lộc và Nhật Chủ');
  assert.equal(res.blocked, false);
  assert.equal(res.category, 'safe');
});

test('AI transparency banner is non-empty in both VI and EN', () => {
  assert.ok(getAiTransparencyBanner('vi').includes('AI'));
  assert.ok(getAiTransparencyBanner('en').includes('AI'));
});

test('Deterministic 256-dim semantic embedding produces unit-normalized vector', () => {
  const vec = computeSemanticEmbedding('Tử Vi Nam Phái cung Mệnh');
  assert.equal(vec.length, EMBEDDING_DIM);
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
  assert.ok(Math.abs(norm - 1) < 1e-4);
});

test('Built-in RAG seed corpus includes >= 115 atomic units covering all 5 disciplines', () => {
  const seeds = buildAllKnowledgeSeeds();
  assert.ok(seeds.length >= 115, `Expected >= 115 seeds, got ${seeds.length}`);
  const systems = new Set(seeds.map((s) => s.system));
  assert.ok(systems.has('tu_vi'));
  assert.ok(systems.has('bat_tu'));
  assert.ok(systems.has('western'));
  assert.ok(systems.has('zodiac'));
  assert.ok(systems.has('tarot'));
});

test('Guardrails block off-topic coding/homework requests while allowing career chart questions', () => {
  const codeRes = evaluateInputGuardrails('Viết code Python tính số Fibonacci bằng quy hoạch động');
  assert.equal(codeRes.blocked, true);
  assert.equal(codeRes.category, 'off_topic');

  const mathRes = evaluateInputGuardrails('Giải phương trình bậc 2 giúp mình');
  assert.equal(mathRes.blocked, true);
  assert.equal(mathRes.category, 'off_topic');

  const careerRes = evaluateInputGuardrails('Mình làm lập trình viên thì cung Quan Lộc lá số này có hợp không?');
  assert.equal(careerRes.blocked, false);
  assert.equal(careerRes.category, 'safe');
});
