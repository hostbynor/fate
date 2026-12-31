import { sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { knowledgeChunks } from '../db/schema.ts';
import { computeSemanticEmbedding } from './embedding.ts';
import { buildAllKnowledgeSeeds, type KnowledgeSeedUnit } from './seed-data.ts';

export interface RetrievedCitation {
  id: number;
  slug: string;
  system: string;
  school: string;
  sourceBook: string;
  chapter: string;
  titleVi: string;
  titleEn: string;
  contentVi: string;
  contentEn: string;
  rrfScore: number;
}

let seedPromise: Promise<void> | null = null;

export async function ensureKnowledgeSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    try {
      const countRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(knowledgeChunks);
      if ((countRes[0]?.count ?? 0) >= 100) {
        return;
      }

      const units = buildAllKnowledgeSeeds();
      await upsertKnowledgeUnits(units);
    } catch (err) {
      console.error('Hybrid RAG auto-seed failed (will retry on next call):', err);
      seedPromise = null;
    }
  })();
  return seedPromise;
}

export async function upsertKnowledgeUnits(units: KnowledgeSeedUnit[]): Promise<void> {
  const batchSize = 25;
  for (let i = 0; i < units.length; i += batchSize) {
    const batch = units.slice(i, i + batchSize);
    const values = batch.map((u) => {
      const combinedText = `${u.titleVi} ${u.titleEn} ${u.entities.join(' ')} ${u.contentVi} ${u.contentEn}`;
      return {
        slug: u.slug,
        system: u.system,
        school: u.school,
        entities: u.entities,
        sourceBook: u.sourceBook,
        chapter: u.chapter,
        titleVi: u.titleVi,
        titleEn: u.titleEn,
        contentVi: u.contentVi,
        contentEn: u.contentEn,
        embedding: computeSemanticEmbedding(combinedText),
      };
    });

    await db
      .insert(knowledgeChunks)
      .values(values)
      .onConflictDoUpdate({
        target: knowledgeChunks.slug,
        set: {
          system: sql`excluded.system`,
          school: sql`excluded.school`,
          entities: sql`excluded.entities`,
          sourceBook: sql`excluded.source_book`,
          chapter: sql`excluded.chapter`,
          titleVi: sql`excluded.title_vi`,
          titleEn: sql`excluded.title_en`,
          contentVi: sql`excluded.content_vi`,
          contentEn: sql`excluded.content_en`,
          embedding: sql`excluded.embedding`,
        },
      });
  }
}

export async function retrieveHybridKnowledge(params: {
  system: 'tu_vi' | 'bat_tu' | 'western' | 'zodiac' | 'tarot' | 'cross_system';
  school?: string;
  queryText: string;
  entities?: string[];
  limit?: number;
}): Promise<RetrievedCitation[]> {
  await ensureKnowledgeSeeded();

  const limit = Math.min(Math.max(params.limit ?? 6, 1), 12);
  const fullQuery = `${params.queryText} ${(params.entities ?? []).join(' ')}`.trim();
  const queryVec = computeSemanticEmbedding(fullQuery);
  const vecLiteral = `[${queryVec.join(',')}]`;

  const allowedSystems =
    params.system === 'cross_system'
      ? ['tu_vi', 'bat_tu', 'western', 'tarot']
      : [params.system];

  const allowedSchools = (() => {
    if (params.system === 'tu_vi' && params.school) {
      if (params.school === 'bac_phai') return ['bac_phai', 'nam_phai'];
      if (params.school === 'thien_luong') return ['thien_luong', 'nam_phai'];
      if (params.school === 'trung_chau') return ['trung_chau', 'nam_phai'];
      return ['nam_phai'];
    }
    if (params.system === 'bat_tu') return ['tu_binh', 'general'];
    if (params.system === 'western') return ['tropical', 'general'];
    if (params.system === 'tarot') return ['rws', 'general'];
    if (params.system === 'zodiac') return ['general'];
    return null;
  })();

  const systemsSql = sql.join(allowedSystems.map((s) => sql`${s}`), sql`, `);
  const schoolCondition = allowedSchools
    ? sql`AND school IN (${sql.join(allowedSchools.map((s) => sql`${s}`), sql`, `)})`
    : sql``;

  const schoolBoost =
    params.system === 'tu_vi' && params.school
      ? sql`CASE WHEN school = ${params.school} THEN 0.025 ELSE 0 END`
      : sql`0`;

  const ftsQuery = fullQuery
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && /^[\p{L}\p{N}]+$/u.test(w))
    .slice(0, 12)
    .join(' | ');

  const safeFts = ftsQuery || 'minh';

  try {
    const result = await db.execute(sql`
      WITH filtered AS (
        SELECT
          id, slug, system, school, source_book, chapter,
          title_vi, title_en, content_vi, content_en, embedding,
          to_tsvector('simple', coalesce(title_vi, '') || ' ' || coalesce(content_vi, '') || ' ' || coalesce(title_en, '') || ' ' || coalesce(content_en, '')) AS fts_doc
        FROM knowledge_chunks
        WHERE system IN (${systemsSql})
        ${schoolCondition}
      ),
      vec_ranked AS (
        SELECT id, ROW_NUMBER() OVER (ORDER BY embedding <=> ${vecLiteral}::vector ASC) AS v_rank
        FROM filtered
        WHERE embedding IS NOT NULL
        LIMIT 30
      ),
      fts_ranked AS (
        SELECT id, ROW_NUMBER() OVER (
          ORDER BY ts_rank_cd(fts_doc, to_tsquery('simple', ${safeFts})) DESC
        ) AS f_rank
        FROM filtered
        WHERE fts_doc @@ to_tsquery('simple', ${safeFts})
        LIMIT 30
      )
      SELECT
        f.id, f.slug, f.system, f.school, f.source_book, f.chapter,
        f.title_vi, f.title_en, f.content_vi, f.content_en,
        (
          COALESCE(1.0 / (60.0 + v.v_rank), 0.0) +
          COALESCE(1.0 / (60.0 + t.f_rank), 0.0) +
          ${schoolBoost}
        ) AS rrf_score
      FROM filtered f
      LEFT JOIN vec_ranked v ON f.id = v.id
      LEFT JOIN fts_ranked t ON f.id = t.id
      ORDER BY rrf_score DESC
      LIMIT ${limit};
    `);

    const rows = (result.rows ?? []) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      system: String(r.system),
      school: String(r.school),
      sourceBook: String(r.source_book),
      chapter: String(r.chapter),
      titleVi: String(r.title_vi),
      titleEn: String(r.title_en),
      contentVi: String(r.content_vi),
      contentEn: String(r.content_en),
      rrfScore: Number(r.rrf_score ?? 0),
    }));
  } catch (error) {
    console.error('Hybrid RAG SQL query failed, using safe in-memory fallback:', error);
    const fallbackSeeds = buildAllKnowledgeSeeds().filter(
      (s) => allowedSystems.includes(s.system) && (!allowedSchools || allowedSchools.includes(s.school)),
    );
    return fallbackSeeds.slice(0, limit).map((s, idx) => ({
      id: idx + 1,
      slug: s.slug,
      system: s.system,
      school: s.school,
      sourceBook: s.sourceBook,
      chapter: s.chapter,
      titleVi: s.titleVi,
      titleEn: s.titleEn,
      contentVi: s.contentVi,
      contentEn: s.contentEn,
      rrfScore: 0.02,
    }));
  }
}
