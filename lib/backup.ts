import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { VocabularyWord } from '@/types/vocabulary';
import { vocabularyCSV } from './import-export';

/** Publish complete backups atomically. Keep previous snapshots for recovery. */
export async function createBackup(
  words: VocabularyWord[],
  directories: string[],
  learning?: Record<string, unknown>,
) {
  const stamp = `${new Date().toISOString().replace(/[:.]/g, '-')}_${randomUUID().slice(0, 8)}`;
  const payloads = {
    [`vocabulary_backup_${stamp}.json`]: JSON.stringify(
      {
        version: learning ? 2 : 1,
        ...(learning ? { learning } : {}),
        exportedAt: new Date().toISOString(),
        vocabulary: words,
      },
      null,
      2,
    ),
    [`vocabulary_backup_${stamp}.csv`]: vocabularyCSV(words),
  };
  for (const directory of directories) {
    await fs.mkdir(directory, { recursive: true });
    for (const [filename, payload] of Object.entries(payloads)) {
      const target = path.join(directory, filename);
      const temporary = `${target}.tmp`;
      try {
        await fs.writeFile(temporary, payload, { flag: 'wx', mode: 0o600 });
        await fs.rename(temporary, target);
      } catch (error) {
        await fs.rm(temporary, { force: true });
        throw error;
      }
    }
  }
  return Object.keys(payloads);
}
