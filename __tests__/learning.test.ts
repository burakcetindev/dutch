import { formatPracticeSentence } from '@/lib/practice';
import { readFileSync } from 'fs';
import { VocabularyWord } from '@/types/vocabulary';
import { validateUpdates, validateWords, ValidationError } from '@/lib/validation';
import { parseJSON, parseCSV, vocabularyCSV } from '@/lib/import-export';
import { displayDutch, reviewQueue, scheduleReview } from '@/lib/review';
import { filterVocabulary, calculateStats, getFilterOptions } from '@/lib/stats';

const word: VocabularyWord = {
  id: 'quote-test',
  dutch: 'fiets',
  english: 'bicycle',
  pos: 'noun · de',
  article: 'de',
  meanings: ['bicycle', 'bike'],
  frequencyRank: 321,
  packId: 'test-pack',
  starred: true,
  suspended: false,
  forms: { plural: 'fietsen', ipa: '/fits/' },
  source: {
    id: 'test',
    url: 'https://en.wiktionary.org/wiki/fiets#Dutch',
    license: 'CC-BY-SA-4.0',
    attribution: 'Wiktionary contributors',
  },
  level: 'A1',
  progress: 'learning',
  categories: ['Travel, locally', 'Quote "test"'],
  functions: ['transport'],
  contexts: ['daily life'],
  grammar: { present: 'ik fiets', past: 'ik fietste', future: 'ik zal fietsen', separable: false },
  example: { nl: 'Hij zegt: "Dag!"\nIk fiets naar huis.', en: 'He says, "Bye!"\nI cycle home.' },
  practice: ['Hallo, wereld! | Hello, world!', 'Zij zegt "hoi".'],
  notes: 'Two lines\nwith a comma, and "quotes".',
  createdAt: '2026-01-01T10:00:00.000Z',
  lastReviewed: '2026-01-02T10:00:00.000Z',
  nextReview: '2026-01-03T10:00:00.000Z',
  intervalDays: 1,
  reviewCount: 2,
};

describe('Lossless vocabulary imports', () => {
  test('CSV round trip preserves multiline text, quotes, list commas, grammar, IDs, and review dates', () => {
    expect(parseCSV(vocabularyCSV([word]))[0]).toEqual(word);
  });
  test('JSON round trip preserves grammar and learning history', () => {
    expect(parseJSON(JSON.stringify({ version: 1, vocabulary: [word] }))[0]).toEqual(word);
  });
  test('legacy headers and grouped levels remain compatible', () => {
    const [parsed] = parseCSV(
      'Dutch Word,English Translation,Level,Grammar Note,Example Sentence (Dutch)\r\n"huis","house","a1 a2","noun","Dit is een huis."',
    );
    expect(parsed).toMatchObject({
      dutch: 'huis',
      english: 'house',
      level: 'A1-A2',
      pos: 'noun',
      example: { nl: 'Dit is een huis.', en: '' },
    });
  });
  test('rejects invalid rows atomically rather than silently dropping vocabulary', () => {
    expect(() => parseJSON(JSON.stringify([word, { dutch: 'bad' }]))).toThrow(ValidationError);
    expect(() => parseCSV('Dutch,English\n"unterminated,word')).toThrow(ValidationError);
    expect(() => parseJSON('{ broken')).toThrow('Invalid JSON');
  });
  test('starter pack is unique, categorized, bilingual, and validates without network access', () => {
    const words = parseJSON(readFileSync('public/data/starter.json', 'utf8'));
    expect(words).toHaveLength(165);
    expect(new Set(words.map((w) => w.dutch.toLowerCase())).size).toBe(words.length);
    expect(words.every((w) => w.pos && w.categories.length && w.example?.nl && w.example?.en)).toBe(
      true,
    );
    expect(
      words.filter((w) => w.pos.startsWith('noun')).every((w) => /^noun · (de|het)/.test(w.pos)),
    ).toBe(true);
  });
});
describe('Input boundaries', () => {
  test.each([
    null,
    [],
    { dutch: ' ' },
    { english: 42 },
    { progress: 'unknown' },
    { level: 'A3' },
    { categories: 'not-an-array' },
    { grammar: { separable: 'yes' } },
    { notes: 'a'.repeat(10001) },
  ])('rejects invalid update %j', (input) => {
    expect(() => validateUpdates(input)).toThrow(ValidationError);
  });
  test('does not accept server-owned scheduling updates', () => {
    expect(() => validateUpdates({ reviewCount: 500, nextReview: 'tomorrow' })).toThrow(
      ValidationError,
    );
  });
  test('rejects empty or oversized imports and invalid learning history', () => {
    expect(() => validateWords([])).toThrow(ValidationError);
    expect(() => validateWords(Array(10001).fill(word))).toThrow(ValidationError);
    expect(() => validateWords([{ ...word, reviewCount: -1 }])).toThrow(ValidationError);
    expect(() => validateWords([{ ...word, nextReview: 'yesterday' }])).toThrow(ValidationError);
  });
});
describe('Spaced recall', () => {
  const now = new Date('2026-01-10T12:00:00Z');
  test('lapses return to learning and are due in ten minutes', () => {
    expect(scheduleReview({ intervalDays: 20, reviewCount: 8 }, 'again', now)).toMatchObject({
      intervalDays: 0,
      reviewCount: 9,
      progress: 'learning',
      nextReview: '2026-01-10T12:10:00.000Z',
    });
  });
  test('intervals grow, reach mastery, and never exceed a year', () => {
    expect(scheduleReview({}, 'good', now).intervalDays).toBe(1);
    expect(scheduleReview({}, 'easy', now).intervalDays).toBe(4);
    expect(scheduleReview({ intervalDays: 4 }, 'good', now)).toMatchObject({
      intervalDays: 8,
      progress: 'mastered',
    });
    expect(scheduleReview({ intervalDays: 300 }, 'easy', now).intervalDays).toBe(365);
  });
  test('overdue reviews precede at most five new words and exclude future reviews', () => {
    const overdue = { ...word, id: 'due' };
    const future = { ...word, id: 'future', nextReview: '2027-01-01T00:00:00Z' };
    const fresh = Array.from({ length: 10 }, (_, i) => ({
      ...word,
      id: `new-${i}`,
      progress: 'new' as const,
    }));
    const queue = reviewQueue([future, ...fresh, overdue], now.getTime());
    expect(queue.map((w) => w.id)).toEqual(['due', 'new-0', 'new-1', 'new-2', 'new-3', 'new-4']);
  });
  test('explicit articles are included without inventing them for unannotated words', () => {
    expect(displayDutch(word)).toBe('de fiets');
    expect(displayDutch({ dutch: 'huis', pos: 'noun · het' })).toBe('het huis');
    expect(displayDutch({ dutch: 'huis', pos: 'noun' })).toBe('huis');
  });
  test('grouped CEFR filtering includes individual levels', () => {
    expect(filterVocabulary([word], { level: 'A1-A2', search: ' Fiets ' })).toHaveLength(1);
  });
});

test('legacy sentence pairs display as readable text without changing ordinary sentences', () => {
  expect(formatPracticeSentence('{"nl":"Ik kom.","en":"I am coming."}')).toBe(
    'Ik kom. | I am coming.',
  );
  expect(formatPracticeSentence('Hallo, wereld!')).toBe('Hallo, wereld!');
  expect(formatPracticeSentence('{"other":"keep me"}')).toBe('{"other":"keep me"}');
});

test('topic navigation combines legacy casing and safely counts special category names', () => {
  const words = [
    { ...word, categories: ['daily life', '__proto__'] },
    { ...word, id: 'other', categories: ['Daily Life'] },
  ];
  expect(calculateStats(words).byCategory['Daily life']).toBe(2);
  expect(calculateStats(words).byCategory['__proto__']).toBe(1);
  expect(getFilterOptions(words).categories).toEqual(['Daily life', '__proto__'].sort());
  expect(filterVocabulary(words, { category: 'DAILY LIFE' })).toHaveLength(2);
});

test('CSV exports neutralize spreadsheet formulas and restore original values', () => {
  for (const note of [
    '=HYPERLINK("https://example.com")',
    '+SUM(1,2)',
    '-1+1',
    '@SUM(1,2)',
    "'=already quoted",
  ]) {
    const exported = vocabularyCSV([{ ...word, notes: note }]);
    expect(exported).not.toContain('"=HYPERLINK');
    expect(parseCSV(exported)[0].notes).toBe(note);
  }
});
