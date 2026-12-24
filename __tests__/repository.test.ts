import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
// Integration tests are opt-in and refuse to use a non-test database.
const connection = process.env.TEST_DATABASE_URL;
if (connection && !new URL(connection).pathname.endsWith('/woord_test'))
  throw new Error('Tests require the dedicated woord_test database.');
if (connection) process.env.DATABASE_URL = connection;
import pool from '@/lib/db';
import { VocabularyRepository, ConflictError } from '@/lib/repository';
import { validateWords } from '@/lib/validation';
const integration = connection ? describe : describe.skip;

integration('Real PostgreSQL persistence', () => {
  const repository = new VocabularyRepository();
  const prefix = `integration-${randomUUID()}`;
  const makeWord = (suffix = 'one') =>
    validateWords([
      {
        id: `${prefix}-${suffix}`,
        dutch: `${prefix}-${suffix}`,
        english: 'test translation',
        level: 'A1',
        categories: ['Test'],
        progress: 'learning',
        notes: 'personal note',
        contexts: ['real database'],
        grammar: { past: 'a past form', separable: true },
      },
    ])[0];
  afterEach(async () => {
    await pool.query('DELETE FROM vocabulary WHERE id LIKE $1', [`${prefix}%`]);
  });
  afterAll(() => pool.end());

  test('round trips notes, contexts, grammar, partial examples, and learning dates', async () => {
    const word = makeWord();
    await repository.import([word]);
    const updated = await repository.update(word.id, {
      notes: 'Changed',
      example: { nl: 'Dutch only', en: '' },
      progress: 'mastered',
    });
    expect(updated).toMatchObject({
      notes: 'Changed',
      contexts: ['real database'],
      grammar: { past: 'a past form', separable: true },
      example: { nl: 'Dutch only', en: '' },
      progress: 'mastered',
    });
    expect(updated?.lastReviewed).toBeDefined();
    expect((await repository.all()).find((w) => w.id === word.id)).toEqual(updated);
  });
  test('case-insensitive concurrent imports cannot create duplicates or reset progress', async () => {
    const word = makeWord();
    const results = await Promise.all([
      repository.import([word]),
      repository.import([
        { ...word, id: randomUUID(), dutch: word.dutch.toUpperCase(), progress: 'new' },
      ]),
    ]);
    expect(results.reduce((sum, r) => sum + r.inserted, 0)).toBe(1);
    const found = (await repository.all()).filter(
      (w) => w.dutch.toLowerCase() === word.dutch.toLowerCase(),
    );
    expect(found).toHaveLength(1);
    expect(found[0].progress).toBe('learning');
  });
  test('imports enrich examples and lists, preserving notes, translation, and review history', async () => {
    const word = makeWord();
    await repository.import([word]);
    const reviewed = await repository.review(word.id, 'easy', randomUUID());
    const incoming = {
      ...word,
      notes: 'overwrite?',
      english: 'different meaning',
      categories: ['Extra'],
      example: { nl: 'Een voorbeeld.', en: 'An example.' },
      progress: 'new' as const,
    };
    expect(await repository.import([incoming])).toMatchObject({ updated: 1 });
    expect(await repository.import([incoming])).toMatchObject({ skipped: 1 });
    expect((await repository.all()).find((w) => w.id === word.id)).toMatchObject({
      notes: 'personal note',
      english: 'test translation',
      categories: ['Test', 'Extra'],
      reviewCount: 1,
      intervalDays: reviewed!.intervalDays,
      fsrsCard: reviewed!.fsrsCard,
    });
  });
  test('rolls back a whole batch on an ID conflict', async () => {
    const word = makeWord();
    await repository.import([word]);
    await expect(
      repository.import([makeWord('two'), { ...makeWord('three'), id: word.id }]),
    ).rejects.toThrow();
    expect((await repository.all()).some((w) => w.id === `${prefix}-two`)).toBe(false);
  });
  test('rejects stale edits and retains the latest saved value', async () => {
    const word = makeWord();
    await repository.import([word]);
    const before = (await repository.all()).find((w) => w.id === word.id)!;
    await repository.update(word.id, { notes: 'newer edit' }, before.updatedAt);
    await expect(
      repository.update(word.id, { notes: 'stale edit' }, before.updatedAt),
    ).rejects.toThrow(ConflictError);
    expect((await repository.all()).find((w) => w.id === word.id)?.notes).toBe('newer edit');
  });
  test('review retries are idempotent and a lapse returns to learning', async () => {
    const word = makeWord();
    await repository.import([word]);
    const requestId = randomUUID();
    const first = await repository.review(word.id, 'easy', requestId);
    const retried = await repository.review(word.id, 'easy', requestId);
    expect(retried).toMatchObject({
      reviewCount: 1,
      intervalDays: first!.intervalDays,
      fsrsCard: first!.fsrsCard,
    });
    await expect(repository.review(word.id, 'again', requestId)).rejects.toThrow(ConflictError);
    expect(await repository.review(word.id, 'again', randomUUID())).toMatchObject({
      reviewCount: 2,
      intervalDays: 0,
      progress: 'learning',
    });
  });
  test('legacy metadata enrichment fills gaps without overwriting personal annotations', async () => {
    const word = { ...makeWord('metadata'), dutch: 'acht', pos: '' };
    await repository.import([word]);
    const migration = readFileSync('migrations/003_legacy_word_metadata.sql', 'utf8');
    await pool.query(migration);
    expect((await repository.all()).find((w) => w.id === word.id)?.pos).toBe('number');
    await repository.update(word.id, { pos: 'personal annotation' });
    await pool.query(migration);
    expect((await repository.all()).find((w) => w.id === word.id)?.pos).toBe('personal annotation');
  });
  test('deletes only the requested word and preserves anonymous activity history', async () => {
    const word = makeWord();
    await repository.import([word, makeWord('two')]);
    await repository.review(word.id, 'good', randomUUID());
    expect(await repository.delete(word.id)).toBe(true);
    expect(await repository.delete(word.id)).toBe(false);
    expect(
      (await pool.query('SELECT request_id FROM review_events WHERE word_id = $1', [word.id]))
        .rowCount,
    ).toBe(0);
    expect((await repository.all()).some((w) => w.id === `${prefix}-two`)).toBe(true);
  });
});
