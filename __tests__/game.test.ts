import { randomUUID } from 'crypto';
import { normalizeAnswer } from '@/lib/learning/labels';
import { gradeAnswer, makeStudyItem, mixExercises } from '@/lib/learning/exercises';
import { levelProgress, localDay, streaks } from '@/lib/learning/achievements';
import { scheduleFSRS, reviewIntervals } from '@/lib/learning/scheduler';
import { validateWords } from '@/lib/validation';

const word = validateWords([
  {
    id: 'learning-fixture',
    dutch: 'fiets',
    english: 'bicycle',
    pos: 'noun',
    article: 'de',
    level: 'A1',
    categories: ['Travel'],
    example: { nl: 'Ik ga met de fiets.', en: 'I travel by bicycle.' },
  },
])[0];
test('typed Dutch requires the recorded noun article and normalizes harmless punctuation', () => {
  const item = makeStudyItem(word, { mode: 'typing', size: 5, direction: 'en-nl' }, 0, []);
  expect(gradeAnswer(item, 'De fiets!').correct).toBe(true);
  expect(gradeAnswer(item, 'fiets').correct).toBe(false);
  expect(gradeAnswer(item, 'het fiets').correct).toBe(false);
  expect(normalizeAnswer('  één  ')).not.toBe(normalizeAnswer('een'));
});
test('cloze construction preserves punctuation and falls back when context is missing', () => {
  expect(makeStudyItem(word, { mode: 'cloze', size: 5, direction: 'en-nl' }, 0, []).sentence).toBe(
    'Ik ga met de _____.',
  );
  expect(
    makeStudyItem(
      { ...word, example: undefined },
      { mode: 'cloze', size: 5, direction: 'en-nl' },
      0,
      [],
    ).kind,
  ).toBe('typing');
});
test('multiple-choice options exclude words sharing a recorded meaning', () => {
  const options = [
    word,
    { ...word, id: randomUUID(), dutch: 'rijwiel', meanings: ['bicycle'] },
    { ...word, id: randomUUID(), dutch: 'huis', english: 'house' },
  ];
  const item = makeStudyItem(word, { mode: 'choice', size: 5, direction: 'en-nl' }, 0, options);
  expect(item.choices).toEqual(['de fiets', 'de huis']);
});
test('streaks use the configured local calendar and retain yesterday’s run', () => {
  expect(localDay(new Date('2026-01-01T23:30:00Z'), 'Europe/Amsterdam')).toBe('2026-01-02');
  expect(streaks(['2026-01-01', '2026-01-02', '2026-01-03'], '2026-01-04')).toEqual({
    streak: 3,
    bestStreak: 3,
  });
  expect(streaks(['2026-01-01', '2026-01-02'], '2026-01-04').streak).toBe(0);
  expect(levelProgress(100)).toEqual({ level: 2, levelXP: 0, nextLevelXP: 300 });
});
test('FSRS preserves full state, advances time, and makes lapses due sooner than easy recall', async () => {
  const now = new Date('2026-01-01T10:00:00Z');
  const again = await scheduleFSRS(word, 'again', now);
  const easy = await scheduleFSRS(word, 'easy', now);
  expect(Date.parse(again.nextReview)).toBeGreaterThan(now.getTime());
  expect(Date.parse(easy.nextReview)).toBeGreaterThan(Date.parse(again.nextReview));
  expect(easy.reviewCount).toBe(1);
  expect(easy.fsrsCard.stability).toBeGreaterThan(0);
  const restored = validateWords([{ ...word, ...easy }])[0];
  const next = await scheduleFSRS(restored, 'good', new Date(easy.nextReview));
  expect(next.reviewCount).toBe(2);
  expect(next.fsrsCard.reps).toBe(2);
  expect(await reviewIntervals(word, now)).toHaveProperty('hard');
});
test('listening grades the recorded lemma without demanding an unheard noun article', () => {
  const item = makeStudyItem(word, { mode: 'listening', size: 5, direction: 'en-nl' }, 0, []);
  expect(item.answer).toBe('fiets');
  expect(gradeAnswer(item, 'fiets').correct).toBe(true);
});
test('choice fallback clears unusable options and cloze never blanks part of a longer word', () => {
  const item = makeStudyItem(word, { mode: 'choice', size: 5, direction: 'en-nl' }, 0, []);
  expect(item.kind).toBe('recall');
  expect(item.choices).toBeUndefined();
  const cloze = makeStudyItem(
    { ...word, example: { nl: 'De fietsers komen.', en: 'The cyclists are coming.' } },
    { mode: 'cloze', size: 5, direction: 'en-nl' },
    0,
    [],
  );
  expect(cloze.kind).toBe('typing');
});
test('a noun with genuinely variable gender accepts either recorded article', () => {
  const item = makeStudyItem(
    { ...word, article: 'de/het' },
    { mode: 'typing', size: 5, direction: 'en-nl' },
    0,
    [],
  );
  expect(gradeAnswer(item, 'de fiets').correct).toBe(true);
  expect(gradeAnswer(item, 'het fiets').correct).toBe(true);
});

test('sentence tiles accept only the assembled Dutch sentence, even with repeated words', () => {
  const withExample = {
    ...word,
    example: { nl: 'Ik ga met de fiets door de stad.', en: 'I cycle through town.' },
  };
  const item = makeStudyItem(withExample, { mode: 'order', size: 1, direction: 'en-nl' }, 45, []);
  expect(item.prompt).toBe(withExample.example.en);
  expect(item.tiles).toHaveLength(8);
  expect(item.tiles?.filter((tile) => tile === 'de')).toHaveLength(2);
  expect(item.tiles?.join(' ')).not.toBe(item.answer);
  expect(gradeAnswer(item, withExample.example.nl).correct).toBe(true);
  expect(gradeAnswer(item, 'Ik ga door de fiets met de stad.').correct).toBe(false);
});

test('English choice keeps one correct meaning and mixed decks spread out formats', () => {
  const candidates = [
    word,
    { ...word, id: 'moped', dutch: 'bromfiets', english: 'moped' },
    { ...word, id: 'scooter', dutch: 'scooter', english: 'moped' },
    { ...word, id: 'boat', dutch: 'boot', english: 'boat' },
  ];
  const options = { mode: 'meaning', size: 4, direction: 'nl-en' } as const;
  const item = makeStudyItem(word, options, 0, candidates);
  expect(item.prompt).toBe('de fiets');
  expect(item.choices).toEqual(['bicycle', 'boat', 'moped']);
  const mixed = mixExercises(
    candidates,
    { ...options, mode: 'mixed' },
    candidates,
    new Map([[word.id, 'choice']]),
    7,
  );
  expect(mixed[0].kind).not.toBe('choice');
  expect(new Set(mixed.map((challenge) => challenge.kind)).size).toBe(4);
});
