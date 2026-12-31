import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { buildAllKnowledgeSeeds, type KnowledgeSeedUnit } from '../src/rag/seed-data.ts';
import { upsertKnowledgeUnits } from '../src/rag/retriever.ts';
import { pool } from '../src/db/index.ts';

async function main() {
  const args = process.argv.slice(2);
  const jsonFlagIndex = args.indexOf('--file');
  let units: KnowledgeSeedUnit[] = [];

  if (jsonFlagIndex !== -1 && args[jsonFlagIndex + 1]) {
    const filePath = path.resolve(process.cwd(), args[jsonFlagIndex + 1]);
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as KnowledgeSeedUnit[];
    if (!Array.isArray(parsed)) {
      throw new Error('Custom ETL JSON file must contain an array of KnowledgeSeedUnit objects.');
    }
    units = parsed;
    console.log(`Loaded ${units.length} custom knowledge units from ${filePath}`);
  } else {
    units = buildAllKnowledgeSeeds();
    console.log(`Seeding ${units.length} built-in Minh Kính atomic knowledge units into PostgreSQL pgvector...`);
  }

  await upsertKnowledgeUnits(units);
  console.log(`Done! Successfully indexed ${units.length} atomic knowledge units.`);
  await pool.end();
}

main().catch(async (err) => {
  console.error('ETL seed error:', err);
  await pool.end().catch(() => undefined);
  process.exit(1);
});
