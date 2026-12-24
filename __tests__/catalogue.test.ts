import { readFileSync } from 'fs';
import path from 'path';
import manifest from '@/public/data/lexicon/manifest.json';
import { validateWords, validateUpdates } from '@/lib/validation';
import { parseJSON, vocabularyCSV, parseCSV } from '@/lib/import-export';
const words = manifest.files.flatMap((file) =>
  parseJSON(readFileSync(path.join('public/data/lexicon', file), 'utf8')),
);
test('the pinned dictionary has 4,000 unique validated lemmas with attributable meanings', () => {
  expect(words).toHaveLength(4000);
  expect(new Set(words.map((word) => word.dutch)).size).toBe(4000);
  expect(validateWords(words)).toHaveLength(4000);
  expect(
    words.every(
      (word) =>
        word.level === 'unassessed' &&
        word.source?.license === 'CC-BY-SA-4.0' &&
        word.source.url.startsWith('https://en.wiktionary.org/wiki/') &&
        word.frequencyRank! > 0,
    ),
  ).toBe(true);
  expect(words.filter((word) => word.article)).toHaveLength(manifest.withArticles);
  expect(words.filter((word) => word.example?.nl && word.example?.en)).toHaveLength(
    manifest.withExamples,
  );
  expect(words.some((word) => word.dutch === 'de' && word.pos.includes('article'))).toBe(true);
});
test('dictionary metadata, licensed audio, and full FSRS state survive CSV export/import', () => {
  const word = words.find((word) => word.audio)!;
  expect(word).toBeDefined();
  const roundTrip = parseCSV(vocabularyCSV([word]))[0];
  expect(roundTrip).toMatchObject({
    dutch: word.dutch,
    meanings: word.meanings,
    source: word.source,
    audio: word.audio,
    frequencyRank: word.frequencyRank,
  });
});
test('imports reject arbitrary remote audio and unsafe source protocols', () => {
  expect(() => validateUpdates({ audio: { url: 'https://example.com/audio.ogg' } })).toThrow(
    'Audio',
  );
  expect(() => validateUpdates({ source: { url: 'javascript:alert(1)' } })).toThrow('HTTPS');
});
test('new unlabeled imports stay unassessed instead of inventing a CEFR level', () => {
  expect(validateWords([{ dutch: 'voorbeeld', english: 'example' }])[0].level).toBe('unassessed');
  expect(parseCSV('Dutch,English\nvoorbeeld,example')[0].level).toBe('unassessed');
});
test('real-life lessons provide four levels, bilingual context, memory cues and lossless exports', () => {
  const manifest = JSON.parse(readFileSync('public/data/situations/manifest.json', 'utf8'));
  const lessons = manifest.files.flatMap((file: string) =>
    parseJSON(readFileSync(`public/data/situations/${file}`, 'utf8')),
  );
  expect(lessons).toHaveLength(manifest.count);
  expect(new Set(lessons.map((word: any) => word.dutch)).size).toBe(manifest.count);
  for (const level of ['A1', 'A2', 'B1', 'B2'])
    expect(
      lessons.filter((word: any) => word.usage?.level === level).length,
    ).toBeGreaterThanOrEqual(40);
  expect(
    lessons.every(
      (word: any) => word.usage?.example.nl && word.usage?.example.en && word.usage?.cue,
    ),
  ).toBe(true);
  expect(parseCSV(vocabularyCSV(lessons))[0].usage).toEqual(lessons[0].usage);
});
test('subject-pronoun expressions remain intact and are not taught as noun gender', () => {
  const manifest = JSON.parse(readFileSync('public/data/situations/manifest.json', 'utf8'));
  const words = manifest.files.flatMap((file: string) =>
    parseJSON(readFileSync(`public/data/situations/${file}`, 'utf8')),
  );
  for (const dutch of ['het gaat goed', 'het regent', 'het liefst', 'de weg vragen']) {
    const word = words.find((item: any) => item.dutch === dutch);
    expect(word).toBeDefined();
    expect(word.article).toBeUndefined();
    expect(word.pos).toBe('expression');
  }
});
