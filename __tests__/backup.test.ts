import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { createBackup } from '@/lib/backup';
import { parseJSON, parseCSV } from '@/lib/import-export';
import { VocabularyWord } from '@/types/vocabulary';

let directory: string;
beforeEach(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'dutch-backup-test-'));
});
afterEach(async () => {
  await fs.rm(directory, { recursive: true, force: true });
});
const word: VocabularyWord = {
  id: 'backup',
  dutch: 'hoi',
  english: 'hello',
  pos: 'interjection',
  level: 'A1-A2',
  categories: ['Conversation'],
  progress: 'learning',
  practice: ['Hoi, daar!'],
  notes: 'A "quoted" note\nwith two lines.',
};

test('backs up to both locations without deleting old recovery files', async () => {
  const mirror = path.join(directory, 'mirror');
  const old = 'vocabulary_backup_previous.json';
  await fs.writeFile(path.join(directory, old), '["previous recovery data"]');
  const filenames = await createBackup([word], [directory, mirror]);
  expect(await fs.readFile(path.join(directory, old), 'utf8')).toBe('["previous recovery data"]');
  for (const filename of filenames) {
    const content = await fs.readFile(path.join(directory, filename), 'utf8');
    expect(await fs.readFile(path.join(mirror, filename), 'utf8')).toBe(content);
    const restored = filename.endsWith('.json') ? parseJSON(content) : parseCSV(content);
    expect(restored[0]).toMatchObject(word);
  }
  expect((await fs.readdir(directory)).filter((f) => f.endsWith('.tmp'))).toEqual([]);
});
test('concurrent backups have distinct names and retain both snapshots', async () => {
  const results = await Promise.all([
    createBackup([word], [directory]),
    createBackup([word], [directory]),
  ]);
  expect(new Set(results.flat()).size).toBe(4);
  expect(await fs.readdir(directory)).toHaveLength(4);
});
test('a failed target does not remove a previous backup', async () => {
  const blocker = path.join(directory, 'not-a-directory');
  await fs.writeFile(blocker, 'previous recovery data');
  await expect(createBackup([word], [blocker])).rejects.toThrow();
  expect(await fs.readFile(blocker, 'utf8')).toBe('previous recovery data');
});
