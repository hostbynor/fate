/**
 * Self-hosted helper script to pre-download all 78 public-domain 1920 Rider-Waite-Smith
 * tarot scans (.jpg) into public/assets/tarot/{slug}.jpg for 100% offline serving.
 *
 * Run on your own server: npx tsx scripts/sync-tarot-assets.ts
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { FULL_TAROT_DECK } from '../src/engines/tarot-deck-data.ts';

const HF_ROWS_URL =
  'https://datasets-server.huggingface.co/rows?dataset=multimodalart/1920-raider-waite-tarot-public-domain&config=default&split=train&offset=0&length=100';

interface HfRow {
  row: {
    image?: { src?: string };
    card_name?: string;
    name?: string;
    caption?: string;
    text?: string;
  };
}

function normalizeName(input: string): string {
  return input
    .toLowerCase()
    .replaceAll('judgement', 'judgment')
    .replaceAll('fortitude', 'strength')
    .replaceAll('coins', 'pentacles')
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function main() {
  const outDir = path.join(process.cwd(), 'public', 'assets', 'tarot');
  await fs.mkdir(outDir, { recursive: true });

  console.log('Fetching 1920 Rider-Waite-Smith index from Hugging Face...');
  const res = await fetch(HF_ROWS_URL);
  if (!res.ok) {
    throw new Error(`HF dataset API returned ${res.status}`);
  }
  const data = (await res.json()) as { rows?: HfRow[] };
  const rows = data.rows ?? [];

  const urlByNormName = new Map<string, string>();
  const orderedUrls: string[] = [];

  for (const entry of rows) {
    const src = entry.row?.image?.src;
    if (!src) continue;
    orderedUrls.push(src);
    const label = entry.row.card_name || entry.row.name || entry.row.caption || entry.row.text || '';
    if (label) {
      urlByNormName.set(normalizeName(label), src);
    }
  }

  let downloaded = 0;
  for (let i = 0; i < FULL_TAROT_DECK.length; i++) {
    const card = FULL_TAROT_DECK[i];
    const targetPath = path.join(outDir, `${card.slug}.jpg`);
    try {
      await fs.access(targetPath);
      downloaded++;
      continue;
    } catch {
      // Download missing file
    }

    const norm = normalizeName(card.nameEn);
    let url = urlByNormName.get(norm);
    if (!url) {
      for (const [k, v] of urlByNormName.entries()) {
        if (k.includes(norm) || norm.includes(k)) {
          url = v;
          break;
        }
      }
    }
    if (!url && orderedUrls[i]) {
      url = orderedUrls[i];
    }
    if (!url) {
      console.warn(`No image URL found for ${card.slug} (${card.nameEn})`);
      continue;
    }

    const imgRes = await fetch(url);
    if (!imgRes.ok) {
      console.warn(`Failed to download ${card.slug}: HTTP ${imgRes.status}`);
      continue;
    }
    const buf = Buffer.from(await imgRes.arrayBuffer());
    await fs.writeFile(targetPath, buf);
    downloaded++;
  }

  console.log(`Synced ${downloaded}/${FULL_TAROT_DECK.length} RWS tarot scans into ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
