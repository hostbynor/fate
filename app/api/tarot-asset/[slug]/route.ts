import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { FULL_TAROT_DECK } from '../../../../src/engines/tarot-deck-data.ts';

const CARD_BY_SLUG = new Map(FULL_TAROT_DECK.map((c, idx) => [c.slug, { card: c, index: idx }]));
const PUBLIC_TAROT_DIR = path.resolve(process.cwd(), 'public', 'assets', 'tarot');
const TMP_CACHE_DIR = path.resolve('/tmp/minhkinh-tarot-cache');
const HF_ROWS_URL =
  'https://datasets-server.huggingface.co/rows?dataset=multimodalart/1920-raider-waite-tarot-public-domain&config=default&split=train&offset=0&length=100';

const ALLOWED_REMOTE_HOSTS = new Set([
  'datasets-server.huggingface.co',
  'huggingface.co',
  'cdn-lfs.huggingface.co',
  'cdn-lfs-us-1.huggingface.co',
  'cdn-lfs.hf.co',
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_TAROT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MiB

function isContainedPath(baseDir: string, targetPath: string): boolean {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget.startsWith(resolvedBase + path.sep);
}

function validateRemoteTarotUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_REMOTE_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface HfRow {
  row: {
    image?: { src?: string };
    card_name?: string;
    name?: string;
    caption?: string;
    text?: string;
  };
}

let hfIndexPromise: Promise<{ byName: Map<string, string>; ordered: string[] }> | null = null;

function normalizeCardName(input: string): string {
  return input
    .toLowerCase()
    .replaceAll('judgement', 'judgment')
    .replaceAll('fortitude', 'strength')
    .replaceAll('coins', 'pentacles')
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function getHfIndex(): Promise<{ byName: Map<string, string>; ordered: string[] }> {
  if (!hfIndexPromise) {
    hfIndexPromise = (async () => {
      const res = await fetch(HF_ROWS_URL, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) {
        throw new Error(`HF index failed with ${res.status}`);
      }
      const data = (await res.json()) as { rows?: HfRow[] };
      const byName = new Map<string, string>();
      const ordered: string[] = [];

      for (const entry of data.rows ?? []) {
        const src = entry.row?.image?.src;
        if (!src) continue;
        ordered.push(src);
        const rawLabel =
          entry.row.card_name || entry.row.name || entry.row.caption || entry.row.text || '';
        if (rawLabel) {
          byName.set(normalizeCardName(rawLabel), src);
        }
      }
      return { byName, ordered };
    })().catch((err) => {
      hfIndexPromise = null;
      throw err;
    });
  }
  return hfIndexPromise;
}

const IMAGE_HEADERS = {
  'Content-Type': 'image/jpeg',
  'Cache-Control': 'public, max-age=31536000, immutable',
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug: rawSlug } = await context.params;
  const slug = rawSlug.replace(/\.jpg$/i, '').trim().toLowerCase();

  // Strict 78-card allowlist prevents SSRF and path traversal
  const entry = CARD_BY_SLUG.get(slug);
  if (!entry) {
    return new Response('Unknown tarot card slug', { status: 404 });
  }

  // 1. Check self-hosted local public/assets/tarot/{slug}.jpg first (with path containment)
  const localPublicPath = path.resolve(PUBLIC_TAROT_DIR, `${slug}.jpg`);
  if (!isContainedPath(PUBLIC_TAROT_DIR, localPublicPath)) {
    return new Response('Invalid tarot asset path', { status: 400 });
  }
  try {
    const bytes = await fs.readFile(localPublicPath);
    if (bytes.length > 0) {
      return new Response(new Uint8Array(bytes), { status: 200, headers: IMAGE_HEADERS });
    }
  } catch {
    // Not pre-synced into public/, continue to OS tmpfs cache
  }

  // 2. Check OS /tmp cache (kept outside workspace sync tree, with path containment)
  const tmpPath = path.resolve(TMP_CACHE_DIR, `${slug}.jpg`);
  if (!isContainedPath(TMP_CACHE_DIR, tmpPath)) {
    return new Response('Invalid cache path', { status: 400 });
  }
  try {
    const cached = await fs.readFile(tmpPath);
    if (cached.length > 0) {
      return new Response(new Uint8Array(cached), { status: 200, headers: IMAGE_HEADERS });
    }
  } catch {
    // Cache miss — fetch authentic 1920 RWS scan from Hugging Face
  }

  try {
    const { byName, ordered } = await getHfIndex();
    const norm = normalizeCardName(entry.card.nameEn);
    let sourceUrl = byName.get(norm);
    if (!sourceUrl) {
      for (const [label, url] of byName.entries()) {
        if (label.includes(norm) || norm.includes(label)) {
          sourceUrl = url;
          break;
        }
      }
    }
    if (!sourceUrl && ordered[entry.index]) {
      sourceUrl = ordered[entry.index];
    }
    if (!sourceUrl) {
      return new Response('Tarot scan unavailable', { status: 404 });
    }

    const validatedUrl = validateRemoteTarotUrl(sourceUrl);
    if (!validatedUrl) {
      return new Response('Blocked untrusted upstream URL', { status: 502 });
    }

    const upstream = await fetch(validatedUrl.toString(), {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    if (!upstream.ok) {
      return new Response('Upstream tarot scan failed', { status: 502 });
    }

    const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_IMAGE_MIMES.has(contentType)) {
      return new Response('Invalid upstream content type', { status: 502 });
    }

    const contentLength = Number(upstream.headers.get('content-length') || '0');
    if (Number.isFinite(contentLength) && contentLength > MAX_TAROT_IMAGE_BYTES) {
      return new Response('Upstream tarot image exceeds size limit', { status: 502 });
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.length === 0 || buf.length > MAX_TAROT_IMAGE_BYTES) {
      return new Response('Upstream tarot image size out of bounds', { status: 502 });
    }

    await fs.mkdir(TMP_CACHE_DIR, { recursive: true });
    await fs.writeFile(tmpPath, buf).catch(() => {});

    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        ...IMAGE_HEADERS,
        'Content-Type': contentType,
      },
    });
  } catch (err) {
    console.error(`Tarot asset proxy error for ${slug}:`, err);
    return new Response('Unable to fetch tarot scan', { status: 503 });
  }
}
