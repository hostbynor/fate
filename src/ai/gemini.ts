import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { readingCache } from '../db/schema.ts';
import type { Language, ReadingMode } from '../engines/types.ts';
import type { RetrievedCitation } from '../rag/retriever.ts';

const COOLDOWN_RATE_LIMIT_MS = 2 * 60 * 1000; // 2 min on 429 / quota
const COOLDOWN_BILLING_OR_AUTH_MS = 30 * 60 * 1000; // 30 min on 402 / 403 / invalid key

const clientCache = new Map<string, GoogleGenAI>();
const keyCooldownUntil = new Map<string, number>();
let roundRobinCursor = 0;

export function parseGeminiApiKeys(env: Record<string, string | undefined> = process.env): string[] {
  const rawList = env['GEMINI_API_KEYS'] || '';
  const single = env['GEMINI_API_KEY'] || '';
  const combined = rawList ? `${rawList},${single}` : single;
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const part of combined.split(/[\n,;]+/)) {
    const trimmed = part.trim().replace(/^["']|["']$/g, '');
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      keys.push(trimmed);
    }
  }
  return keys;
}

export function resetGeminiKeyPoolStateForTests(): void {
  keyCooldownUntil.clear();
  roundRobinCursor = 0;
}

export function markGeminiKeyCooldown(apiKey: string, durationMs: number, now = Date.now()): void {
  keyCooldownUntil.set(apiKey, now + durationMs);
}

export function selectOrderedGeminiKeys(
  keys: string[],
  now = Date.now(),
): string[] {
  if (keys.length === 0) return [];
  const start = roundRobinCursor % keys.length;
  roundRobinCursor = (start + 1) % keys.length;

  const rotated: string[] = [];
  for (let i = 0; i < keys.length; i++) {
    rotated.push(keys[(start + i) % keys.length]);
  }

  const healthy = rotated.filter((k) => (keyCooldownUntil.get(k) ?? 0) <= now);
  if (healthy.length > 0) return healthy;
  // All keys are on cooldown — try them sorted by earliest cooldown expiry
  return [...rotated].sort(
    (a, b) => (keyCooldownUntil.get(a) ?? 0) - (keyCooldownUntil.get(b) ?? 0),
  );
}

function getClientForKey(apiKey: string): GoogleGenAI {
  let client = clientCache.get(apiKey);
  if (!client) {
    client = new GoogleGenAI({ apiKey });
    clientCache.set(apiKey, client);
  }
  return client;
}

export function getGeminiClient(): GoogleGenAI {
  const keys = parseGeminiApiKeys();
  if (keys.length === 0) {
    throw new Error('GEMINI_API_KEYS or GEMINI_API_KEY is not configured on the server.');
  }
  const ordered = selectOrderedGeminiKeys(keys);
  return getClientForKey(ordered[0]);
}

export function getConfiguredModels() {
  return {
    fast: process.env['GEMINI_MODEL_FAST'] || 'gemini-3.1-flash-lite',
    main: process.env['GEMINI_MODEL_MAIN'] || 'gemini-3.5-flash-lite',
  };
}

export function buildReadingCacheKey(payload: {
  system: string;
  school: string;
  lang: Language;
  readingMode: ReadingMode;
  deterministicSignature: string;
  question: string;
}): string {
  const normalized = JSON.stringify({
    s: payload.system,
    sc: payload.school,
    l: payload.lang,
    m: payload.readingMode,
    sig: payload.deterministicSignature,
    q: payload.question.trim().toLowerCase(),
  });
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export async function getCachedReading(cacheKey: string) {
  try {
    const rows = await db
      .select()
      .from(readingCache)
      .where(eq(readingCache.cacheKey, cacheKey))
      .limit(1);
    if (rows.length === 0) return null;

    await db
      .update(readingCache)
      .set({ hitCount: sql`${readingCache.hitCount} + 1`, updatedAt: new Date() })
      .where(eq(readingCache.id, rows[0].id));

    return rows[0];
  } catch (err) {
    console.error('Cache lookup failed (proceeding uncached):', err);
    return null;
  }
}

export async function saveCachedReading(params: {
  cacheKey: string;
  system: string;
  school: string;
  lang: Language;
  readingMode: ReadingMode;
  modelUsed: string;
  citations: RetrievedCitation[];
  content: string;
}) {
  try {
    await db
      .insert(readingCache)
      .values({
        cacheKey: params.cacheKey,
        system: params.system,
        school: params.school,
        lang: params.lang,
        readingMode: params.readingMode,
        modelUsed: params.modelUsed,
        citationsJson: params.citations,
        content: params.content,
      })
      .onConflictDoUpdate({
        target: readingCache.cacheKey,
        set: {
          content: params.content,
          citationsJson: params.citations,
          modelUsed: params.modelUsed,
          updatedAt: new Date(),
        },
      });
  } catch (err) {
    console.error('Cache write failed (non-fatal):', err);
  }
}

const INLINE_SOURCE_TAG_RE = /\s*\[(?:nguồn|source)\s*\d+(?:\s*[,;&–-]\s*(?:(?:nguồn|source)\s*)?\d+)*\]/gi;

export function stripInlineSourceTags(text: string): string {
  return text
    .replace(INLINE_SOURCE_TAG_RE, '')
    .replace(/[ \t]+([.,;:!?])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ');
}

export function buildSystemInstruction(params: {
  system: string;
  school: string;
  lang: Language;
  readingMode: ReadingMode;
}): string {
  const isVi = params.lang === 'vi';
  const modeGuidance =
    params.readingMode === 'academic'
      ? isVi
        ? 'Chế độ CHI TIẾT: Phân tích sâu sắc, đa chiều khoảng 300–450 chữ, trình bày mạch lạc bằng các đề mục ngắn gọn (nhấn mạnh cơ chế sao/cung/góc chiếu/lá bài và 2–3 gợi ý thực tế cuối bài).'
        : 'DETAILED MODE: Provide a thorough, multi-angle analysis (~300–450 words) structured with clear concise headings covering symbolic mechanics and 2–3 practical reflections.'
      : isVi
        ? 'Chế độ NGẮN GỌN: Trả lời súc tích, đi thẳng trọng tâm theo phong cách trò chuyện tự nhiên khoảng 100–180 chữ (2–3 đoạn ngắn hoặc 3 gạch đầu dòng gọn). Không chia khung đề mục dài dòng nếu người dùng không yêu cầu.'
        : 'CONCISE MODE: Reply briskly and directly in a warm conversational tone (~100–180 words, 2–3 short paragraphs or 3 tight bullets). Avoid lengthy section templates unless asked.';

  return [
    isVi
      ? 'Bạn là Minh Kính — một học giả chiêm nghiệm cổ học Đông – Tây điềm tĩnh, sâu sắc và chuẩn mực.'
      : 'You are Minh Kính — a calm, thoughtful Eastern & Western classical scholar.',
    modeGuidance,
    isVi
      ? 'QUY TẮC BẮT BUỘC:\n1. Tuyệt đối KHÔNG tự tính lại ngày âm, sao, trụ hay tọa độ hành tinh — chỉ luận giải dựa trên thông số lá số và cổ thư tham chiếu được cung cấp.\n2. Viết tự nhiên như một học giả thực thụ. TUYỆT ĐỐI KHÔNG nhắc tới hay để lộ các từ kỹ thuật như "JSON", "RAG", "ngữ cảnh được cung cấp", "tài liệu truy xuất", "database", "prompt", "hệ thống tính toán", và KHÔNG dùng câu mở đầu sáo rỗng kiểu "Tuyệt vời! Hãy cùng khám phá...".\n3. TUYỆT ĐỐI KHÔNG chèn các ký hiệu trích dẫn kiểu "[Nguồn 1]", "[Nguồn 2]", "[Source 1]" vào trong câu văn. Hãy lồng ghép tinh thần cổ thư tự nhiên vào lời giải.\n4. Tuyệt đối giữ 4 ranh giới đỏ: không chẩn đoán/kê đơn y khoa, không khuyến nghị mua bán cổ phiếu/crypto/xổ số, không hù dọa giải hạn mê tín.\n5. Giữ đúng phạm vi chuyên môn: TUYỆT ĐỐI từ chối lịch sự trong 1–2 câu mọi yêu cầu không liên quan (viết code, giải toán, bài tập, dịch thuật, công thức nấu ăn, tin tức/kiến thức kỹ thuật) — không thực hiện và không gượng ép gắn vào sao hay lá bài. Vẫn chào đón các câu hỏi đời sống, sự nghiệp, tình cảm và tâm lý để soi chiếu qua lá số.'
      : 'MANDATORY RULES:\n1. NEVER recalculate calendars, star placements, pillars, or planetary coordinates—interpret ONLY the chart details and classical references provided.\n2. Write naturally as a seasoned classical scholar. NEVER mention technical terms such as "JSON", "RAG", "provided context", "retrieved documents", "database", "prompt", or "calculation engine", and NEVER use cliché openers like "Great! Let\'s explore...".\n3. NEVER insert inline bracketed citation tags like "[Source 1]", "[Source 2]", or "[Nguồn 1]" into your prose. Weave classical insights naturally into your explanation.\n4. Strictly respect the 4 red lines: no medical diagnosis, no financial/investment picks, no superstitious fear-mongering.\n5. Stay strictly on-topic: politely decline in 1–2 sentences any unrelated request (coding, math, homework, translation, recipes, general tech trivia)—never fulfill it or forcibly tie it to a star/card. Still welcome life, career, relationship, and psychological reflection grounded in the chart.',
  ].join('\n\n');
}

export function classifyGeminiKeyError(
  err: unknown,
): 'rate_limit' | 'billing_or_auth' | 'transient' | 'model_unavailable' | 'other' {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('402') ||
    msg.includes('403') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('prepayment credits') ||
    msg.includes('PERMISSION_DENIED')
  ) {
    return 'billing_or_auth';
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Quota')) {
    return 'rate_limit';
  }
  if (msg.includes('404') || msg.includes('NOT_FOUND') || msg.includes('no longer available')) {
    return 'model_unavailable';
  }
  if (msg.includes('503') || msg.includes('500') || msg.includes('UNAVAILABLE') || msg.includes('high demand')) {
    return 'transient';
  }
  return 'other';
}

export async function* streamGeminiReading(params: {
  prompt: string;
  systemInstruction: string;
  tier: 'fast' | 'main';
}): AsyncGenerator<{ delta?: string; modelUsed: string; retrying?: number }> {
  const keys = parseGeminiApiKeys();
  if (keys.length === 0) {
    throw new Error('GEMINI_API_KEYS or GEMINI_API_KEY is not configured on the server.');
  }

  const models = getConfiguredModels();
  const primaryModel = params.tier === 'fast' ? models.fast : models.main;
  const candidateModels =
    params.tier === 'main' && models.fast !== models.main
      ? [primaryModel, models.fast]
      : [primaryModel];

  let lastError: unknown;
  let retryCount = 0;

  for (const model of candidateModels) {
    const orderedKeys = selectOrderedGeminiKeys(keys);
    for (const apiKey of orderedKeys) {
      let emittedAnyText = false;
      try {
        const ai = getClientForKey(apiKey);
        const stream = await ai.models.generateContentStream({
          model,
          contents: params.prompt,
          config: {
            systemInstruction: params.systemInstruction,
          },
        });

        for await (const chunk of stream) {
          if (chunk.text) {
            emittedAnyText = true;
            yield { delta: chunk.text, modelUsed: model };
          }
        }
        return;
      } catch (err) {
        lastError = err;
        const kind = classifyGeminiKeyError(err);
        if (kind === 'billing_or_auth') {
          markGeminiKeyCooldown(apiKey, COOLDOWN_BILLING_OR_AUTH_MS);
        } else if (kind === 'rate_limit') {
          markGeminiKeyCooldown(apiKey, COOLDOWN_RATE_LIMIT_MS);
        }

        // If we already streamed partial text to the client, do not restart mid-answer
        if (emittedAnyText) {
          throw err;
        }

        // On model_unavailable, break out to fallback model immediately
        if (kind === 'model_unavailable') {
          break;
        }

        if (kind === 'billing_or_auth' || kind === 'rate_limit' || kind === 'transient') {
          retryCount += 1;
          yield { modelUsed: model, retrying: retryCount };
          continue;
        }
        throw err;
      }
    }
  }

  throw lastError;
}
