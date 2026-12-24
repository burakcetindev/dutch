import { promises as fs } from 'fs';
import path from 'path';
import { parseJSON } from '@/lib/import-export';
import { vocabularyRepository } from '@/lib/repository';
import { transaction } from '@/lib/server/transaction';
import { ValidationError } from '@/lib/validation';
import situations from '@/public/data/situations/manifest.json';
import manifest from '@/public/data/lexicon/manifest.json';

export const packDefinitions = [
  {
    id: 'starter',
    version: '2',
    title: 'First steps',
    subtitle: 'A practical foundation with complete examples.',
    count: 165,
    withExamples: 165,
    withArticles: 58,
    license: 'Original examples · OpenTaal headwords',
    color: 'mint',
  },
  {
    id: 'lexicon',
    version: manifest.version,
    title: 'Everyday Dutch',
    subtitle: 'Frequency-ranked words, meanings, noun articles and real examples.',
    count: manifest.count,
    withExamples: manifest.withExamples,
    withArticles: manifest.withArticles,
    license: 'CC BY-SA 4.0 · CC BY 4.0 frequency data',
    color: 'violet',
  },
  {
    id: 'situations',
    version: situations.version,
    title: 'Real-life Dutch · A1–B2',
    subtitle: 'Practical situations, translated examples and memory cues.',
    count: situations.count,
    withExamples: situations.count,
    withArticles: situations.withArticles,
    license: 'Original lessons · CC BY 4.0',
    color: 'amber',
  },
] as const;

/** Install pinned offline content atomically without replacing personal translations or progress. */
export async function installPack(id: string) {
  const pack = packDefinitions.find((item) => item.id === id);
  if (!pack) throw new ValidationError('Choose an available vocabulary pack.');
  const files =
    id === 'starter'
      ? ['starter.json']
      : id === 'situations'
        ? situations.files.map((file) => `situations/${file}`)
        : manifest.files.map((file) => `lexicon/${file}`);
  const words = (
    await Promise.all(
      files.map(async (file) =>
        parseJSON(await fs.readFile(path.join(process.cwd(), 'public/data', file), 'utf8')),
      ),
    )
  )
    .flat()
    .map((word) => ({ ...word, packId: id }));
  return transaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(174322)');
    const existing = await client.query('SELECT version FROM installed_packs WHERE id=$1', [id]);
    if (existing.rows[0]?.version === pack.version)
      return { inserted: 0, updated: 0, skipped: words.length, installed: true };
    const counts = await vocabularyRepository.import(words, client);
    await client.query(
      'INSERT INTO installed_packs(id,version) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET version=excluded.version,installed_at=clock_timestamp()',
      [id, pack.version],
    );
    return { ...counts, installed: true };
  });
}
