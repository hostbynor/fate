export const EMBEDDING_DIM = 256;

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fnv1aHash(str: string, seed = 2166136261): number {
  let hash = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash >>> 0;
}

export function computeSemanticEmbedding(text: string): number[] {
  const vec = new Float64Array(EMBEDDING_DIM);
  const norm = normalizeText(text);
  if (!norm) {
    vec[0] = 1;
    return Array.from(vec);
  }

  const tokens = norm.split(' ').filter((t) => t.length >= 2);
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const h1 = fnv1aHash(tok, 2166136261);
    const h2 = fnv1aHash(tok, 374761393);
    const idx1 = h1 % EMBEDDING_DIM;
    const idx2 = h2 % EMBEDDING_DIM;
    const sign1 = (h1 & 1) === 0 ? 1 : -1;
    const sign2 = (h2 & 1) === 0 ? 1 : -1;
    vec[idx1] += 2.0 * sign1;
    vec[idx2] += 1.0 * sign2;

    if (i + 1 < tokens.length) {
      const bigram = `${tok}_${tokens[i + 1]}`;
      const hb = fnv1aHash(bigram, 1469598103);
      vec[hb % EMBEDDING_DIM] += 1.5 * ((hb & 1) === 0 ? 1 : -1);
    }

    if (tok.length >= 4) {
      for (let k = 0; k <= tok.length - 3; k++) {
        const tri = tok.slice(k, k + 3);
        const ht = fnv1aHash(tri, 2654435761);
        vec[ht % EMBEDDING_DIM] += 0.35 * ((ht & 1) === 0 ? 1 : -1);
      }
    }
  }

  let normSq = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) normSq += vec[i] * vec[i];
  const mag = Math.sqrt(normSq) || 1;
  return Array.from(vec, (v) => Math.round((v / mag) * 1e6) / 1e6);
}
