import crypto from 'node:crypto';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { evaluateInputGuardrails, getAiTransparencyBanner } from '../../../src/ai/guardrails.ts';
import {
  buildReadingCacheKey,
  buildSystemInstruction,
  getCachedReading,
  saveCachedReading,
  streamGeminiReading,
  stripInlineSourceTags,
} from '../../../src/ai/gemini.ts';
import { retrieveHybridKnowledge, type RetrievedCitation } from '../../../src/rag/retriever.ts';
import { requireAuthenticatedUser, verifySameOriginMutation } from '../../../src/lib/auth-server.ts';
import { db } from '../../../src/db/index.ts';
import { chatMessages } from '../../../src/db/schema.ts';

const HistoryTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().max(6000),
});

const AttachedContextSchema = z.object({
  system: z.enum(['tu_vi', 'bat_tu', 'western', 'zodiac', 'tarot', 'cross_system']),
  label: z.string().max(120),
  school: z.string().max(60).optional(),
  chartSummary: z.string().max(12000),
  entities: z.array(z.string().max(80)).max(20).default([]),
});

const ReadingRequestSchema = z.object({
  system: z.enum(['tu_vi', 'bat_tu', 'western', 'zodiac', 'tarot', 'cross_system']),
  school: z.string().max(60).default('general'),
  lang: z.enum(['vi', 'en']).default('vi'),
  readingMode: z.enum(['psychology', 'academic']).default('psychology'),
  deterministicSignature: z.string().min(3).max(400),
  chartSummary: z.string().min(10).max(16000),
  entities: z.array(z.string().max(80)).max(25).default([]),
  question: z.string().max(1500).default(''),
  tier: z.enum(['fast', 'main']).default('main'),
  bypassCache: z.boolean().default(false),
  sessionId: z.string().max(120).optional(),
  history: z.array(HistoryTurnSchema).max(16).default([]),
  attachedContexts: z.array(AttachedContextSchema).max(5).default([]),
});

function formatSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return Response.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const authUser = await requireAuthenticatedUser(req);
  if (!authUser) {
    return Response.json(
      { error: 'Vui lòng đăng nhập để sử dụng Trợ lý Minh Kính.' },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = ReadingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: 'Invalid reading payload', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const sessionId =
    input.sessionId && /^[a-zA-Z0-9_-]{4,120}$/.test(input.sessionId.trim())
      ? input.sessionId.trim()
      : `chat_${crypto.randomUUID()}`;
  const banner = getAiTransparencyBanner(input.lang);

  const guardrail = evaluateInputGuardrails(input.question);
  if (guardrail.blocked) {
    const safeMsg = input.lang === 'vi' ? guardrail.messageVi : guardrail.messageEn;
    const stream = new ReadableStream({
      start(controller) {
        const enc = new TextEncoder();
        controller.enqueue(
          enc.encode(
            formatSse('meta', {
              banner,
              cached: false,
              citations: [],
              guardrail: guardrail.category,
              sessionId,
            }),
          ),
        );
        controller.enqueue(enc.encode(formatSse('delta', { text: safeMsg ?? '' })));
        controller.enqueue(
          enc.encode(formatSse('done', { cached: false, modelUsed: 'guardrail-policy', sessionId })),
        );
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }

  const isMultiTurnOrMultiContext =
    input.history.length > 0 || input.attachedContexts.length > 0;

  const cacheKey = buildReadingCacheKey({
    system: input.system,
    school: input.school,
    lang: input.lang,
    readingMode: input.readingMode,
    deterministicSignature: input.deterministicSignature,
    question: input.question,
  });

  if (!input.bypassCache && !isMultiTurnOrMultiContext) {
    const cached = await getCachedReading(cacheKey);
    if (cached) {
      const cleanCached = stripInlineSourceTags(cached.content);
      await db
        .insert(chatMessages)
        .values([
          {
            userId: authUser.id,
            sessionId,
            system: input.system,
            role: 'user',
            content: input.question.trim() || '[Luận giải tổng quan]',
            citationsJson: [],
          },
          {
            userId: authUser.id,
            sessionId,
            system: input.system,
            role: 'assistant',
            content: cleanCached,
            citationsJson: cached.citationsJson ?? [],
          },
        ])
        .catch((err) => console.error('Chat log insert failed (non-fatal):', err));

      const enc = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          controller.enqueue(
            enc.encode(
              formatSse('meta', {
                banner,
                cached: true,
                modelUsed: cached.modelUsed,
                citations: cached.citationsJson ?? [],
                sessionId,
              }),
            ),
          );
          const chunks = cleanCached.match(/[\s\S]{1,120}(\s|$)/g) ?? [cleanCached];
          for (const chunk of chunks) {
            controller.enqueue(enc.encode(formatSse('delta', { text: chunk })));
          }
          controller.enqueue(
            enc.encode(
              formatSse('done', { cached: true, modelUsed: cached.modelUsed, sessionId }),
            ),
          );
          controller.close();
        },
      });
      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        },
      });
    }
  }

  const primaryCitations = await retrieveHybridKnowledge({
    system: input.system,
    school: input.school,
    queryText: `${input.question} ${input.chartSummary.slice(0, 600)}`,
    entities: input.entities,
    limit: 6,
  });

  const citationBySlug = new Map<string, RetrievedCitation>();
  for (const c of primaryCitations) {
    citationBySlug.set(c.slug, c);
  }

  if (input.attachedContexts.length > 0) {
    const attachedLookups = await Promise.all(
      input.attachedContexts.slice(0, 3).map((ctx) =>
        retrieveHybridKnowledge({
          system: ctx.system,
          school: ctx.school || 'general',
          queryText: `${input.question} ${ctx.chartSummary.slice(0, 400)}`,
          entities: ctx.entities.slice(0, 10),
          limit: 3,
        }).catch(() => [] as RetrievedCitation[]),
      ),
    );
    for (const list of attachedLookups) {
      for (const c of list) {
        if (!citationBySlug.has(c.slug) && citationBySlug.size < 10) {
          citationBySlug.set(c.slug, c);
        }
      }
    }
  }

  const citations = Array.from(citationBySlug.values());

  const ragContext = citations
    .map((c, idx) => {
      const title = input.lang === 'vi' ? c.titleVi : c.titleEn;
      const bodyText = input.lang === 'vi' ? c.contentVi : c.contentEn;
      return `[${input.lang === 'vi' ? 'Nguồn' : 'Source'} ${idx + 1}] ${title} (${c.sourceBook} — ${c.chapter})\n${bodyText}`;
    })
    .join('\n\n');

  const promptSections: string[] = [
    input.lang === 'vi'
      ? `### THÔNG SỐ LÁ SỐ CHÍNH (${input.system} / ${input.school})\n${input.chartSummary}`
      : `### PRIMARY CHART DETAILS (${input.system} / ${input.school})\n${input.chartSummary}`,
  ];

  if (input.attachedContexts.length > 0) {
    const attachedBlock = input.attachedContexts
      .map(
        (ctx, idx) =>
          `#### [${idx + 1}] ${ctx.label} (${ctx.system}${ctx.school ? ` / ${ctx.school}` : ''})\n${ctx.chartSummary}`,
      )
      .join('\n\n');
    promptSections.push(
      input.lang === 'vi'
        ? `### BỐI CẢNH ĐÍNH KÈM ĐỂ ĐỐI CHIẾU SONG HỆ\n${attachedBlock}`
        : `### ATTACHED CROSS-DISCIPLINE CONTEXTS\n${attachedBlock}`,
    );
  }

  promptSections.push(
    input.lang === 'vi'
      ? `### CỔ THƯ THAM CHIẾU THEO TRƯỜNG PHÁI\n${ragContext}`
      : `### CLASSICAL REFERENCES BY SCHOOL\n${ragContext}`,
  );

  if (input.history.length > 0) {
    const historyBlock = input.history
      .map((turn) => {
        const speaker =
          turn.role === 'user'
            ? input.lang === 'vi'
              ? 'Người dùng'
              : 'User'
            : 'Minh Kính';
        return `${speaker}: ${turn.content}`;
      })
      .join('\n\n');
    promptSections.push(
      input.lang === 'vi'
        ? `### LỊCH SỬ HỘI THOẠI TRƯỚC ĐÓ\n${historyBlock}`
        : `### PRIOR CONVERSATION HISTORY\n${historyBlock}`,
    );
  }

  promptSections.push(
    input.question.trim()
      ? `${input.lang === 'vi' ? '### CÂU HỎI HIỆN TẠI CỦA NGƯỜI DÙNG' : '### CURRENT USER QUESTION'}\n${input.question.trim()}`
      : input.lang === 'vi'
        ? '### YÊU CẦU\nHãy tổng hợp luận giải toàn diện, mạch lạc và cân bằng cho lá số / trải bài trên.'
        : '### TASK\nProvide a clear, balanced, grounded synthesis for the chart or spread above.',
  );

  const prompt = promptSections.join('\n\n');

  const systemInstruction = buildSystemInstruction({
    system: input.system,
    school: input.school,
    lang: input.lang,
    readingMode: input.readingMode,
  });

  const enc = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let fullText = '';
      let modelUsed = '';

      controller.enqueue(
        enc.encode(
          formatSse('meta', {
            banner,
            cached: false,
            sessionId,
            citations: citations.map((c) => ({
              id: c.id,
              slug: c.slug,
              system: c.system,
              school: c.school,
              sourceBook: c.sourceBook,
              chapter: c.chapter,
              titleVi: c.titleVi,
              titleEn: c.titleEn,
            })),
          }),
        ),
      );

      try {
        let pendingTagBuf = '';
        for await (const step of streamGeminiReading({
          prompt,
          systemInstruction,
          tier: input.tier,
        })) {
          modelUsed = step.modelUsed;
          if (step.retrying) {
            controller.enqueue(
              enc.encode(
                formatSse('status', {
                  message:
                    input.lang === 'vi'
                      ? 'Hệ thống luận giải đang hơi đông, đang tự động thử lại...'
                      : 'Our reading service is momentarily busy — automatically retrying...',
                }),
              ),
            );
          }
          if (step.delta) {
            pendingTagBuf += step.delta;
            const lastOpen = pendingTagBuf.lastIndexOf('[');
            const hasUnclosedTag =
              lastOpen !== -1 &&
              pendingTagBuf.indexOf(']', lastOpen) === -1 &&
              pendingTagBuf.length - lastOpen <= 32;
            const readyPart = hasUnclosedTag ? pendingTagBuf.slice(0, lastOpen) : pendingTagBuf;
            pendingTagBuf = hasUnclosedTag ? pendingTagBuf.slice(lastOpen) : '';
            if (readyPart) {
              const cleaned = stripInlineSourceTags(readyPart);
              if (cleaned) {
                fullText += cleaned;
                controller.enqueue(enc.encode(formatSse('delta', { text: cleaned })));
              }
            }
          }
        }
        if (pendingTagBuf) {
          const cleanedTail = stripInlineSourceTags(pendingTagBuf);
          if (cleanedTail) {
            fullText += cleanedTail;
            controller.enqueue(enc.encode(formatSse('delta', { text: cleanedTail })));
          }
        }
        fullText = stripInlineSourceTags(fullText);

        if (fullText.trim().length > 0) {
          if (fullText.trim().length > 20 && !isMultiTurnOrMultiContext) {
            await saveCachedReading({
              cacheKey,
              system: input.system,
              school: input.school,
              lang: input.lang,
              readingMode: input.readingMode,
              modelUsed: modelUsed || 'gemini',
              citations,
              content: fullText,
            });
          }

          await db
            .insert(chatMessages)
            .values([
              {
                userId: authUser.id,
                sessionId,
                system: input.system,
                role: 'user',
                content: input.question.trim() || '[Luận giải tổng quan]',
                citationsJson: [],
              },
              {
                userId: authUser.id,
                sessionId,
                system: input.system,
                role: 'assistant',
                content: fullText,
                citationsJson: citations,
              },
            ])
            .catch((err) => console.error('Chat log insert failed (non-fatal):', err));
        }

        controller.enqueue(
          enc.encode(formatSse('done', { cached: false, modelUsed, sessionId })),
        );
      } catch (err) {
        const rawMsg = err instanceof Error ? err.message : String(err);
        const is429 = rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED');
        const friendly = is429
          ? input.lang === 'vi'
            ? 'Hệ thống luận giải đang hơi đông, bạn vui lòng thử lại sau ít giây nhé.'
            : 'Our reading service is momentarily busy. Please try again in a few moments.'
          : input.lang === 'vi'
            ? 'Chưa thể kết nối phần luận giải lúc này. Bạn vui lòng thử lại sau giây lát nhé.'
            : 'Unable to complete the reading right now. Please try again shortly.';

        controller.enqueue(enc.encode(formatSse('error', { message: friendly })));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
