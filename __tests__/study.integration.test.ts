import { randomUUID } from 'crypto';
const connection = process.env.TEST_DATABASE_URL;
if (connection && !new URL(connection).pathname.endsWith('/woord_test'))
  throw new Error('Tests require woord_test.');
if (connection) process.env.DATABASE_URL = connection;
import pool from '@/lib/db';
import { vocabularyRepository } from '@/lib/repository';
import { validateWords } from '@/lib/validation';
import {
  startSession,
  answerSession,
  getSession,
  revealSession,
  abandonSession,
} from '@/lib/server/study-sessions';
import { gameSummary, saveSettings } from '@/lib/server/game-progress';
import { exportArchive, restoreArchive } from '@/lib/server/archive';
import { transaction } from '@/lib/server/transaction';
import { practiceHistory } from '@/lib/server/practice-history';
import { wordHistory } from '@/lib/server/word-history';
import { queryLibrary } from '@/lib/server/library';
import { StudySession } from '@/types/learning';

const integration = connection ? describe : describe.skip;
integration('Persistent learning game and complete recovery', () => {
  const words = validateWords(
    ['fiets', 'huis', 'boek', 'tafel', 'deur'].map((dutch, index) => ({
      id: `study-fixture-${index}`,
      dutch,
      english: ['bicycle', 'house', 'book', 'table', 'door'][index],
      article: ['de', 'het', 'het', 'de', 'de'][index],
      pos: 'noun',
      categories: ['Fixture'],
      level: 'unassessed',
      frequencyRank: index + 1,
    })),
  );
  beforeEach(async () => {
    await pool.query('DELETE FROM review_events');
    await pool.query('DELETE FROM study_sessions');
    await pool.query('DELETE FROM daily_word_rewards');
    await pool.query('DELETE FROM achievements');
    await pool.query('DELETE FROM vocabulary');
    await saveSettings({
      dailyGoal: 10,
      newPerDay: 10,
      timezone: 'Europe/Amsterdam',
      sound: false,
    });
    await vocabularyRepository.import(words);
  });
  afterAll(async () => {
    await pool.query('DELETE FROM review_events');
    await pool.query('DELETE FROM study_sessions');
    await pool.query('DELETE FROM daily_word_rewards');
    await pool.query('DELETE FROM achievements');
    await pool.query("DELETE FROM vocabulary WHERE id LIKE 'study-fixture-%'");
    await pool.end();
  });
  const start = async (
    mode: 'typing' | 'recall' | 'article' = 'typing',
    cram = false,
    ids?: string[],
  ) =>
    (await startSession(
      { mode, size: 5, direction: 'en-nl', category: 'Fixture', cram, ids },
      randomUUID(),
    )) as StudySession;
  const answer = (session: StudySession, value: string, requestId = randomUUID()) =>
    answerSession({ id: session.id, position: session.position, requestId, answer: value });

  test('a session survives refresh, and retries cannot double progress or rewards', async () => {
    const session = await start();
    expect(await getSession(session.id)).toMatchObject({ id: session.id, position: 0, total: 5 });
    expect(await start()).toMatchObject({ id: session.id });
    const requestId = randomUUID();
    const result = await answer(session, 'de fiets', requestId);
    expect(result).toMatchObject({
      correct: true,
      xp: 12,
      scheduled: true,
      session: { position: 1 },
    });
    expect(await answer(session, 'de fiets', requestId)).toMatchObject({
      xp: 12,
      session: { position: 1 },
    });
    expect((await vocabularyRepository.all()).find((word) => word.dutch === 'fiets')).toMatchObject(
      { reviewCount: 1, progress: 'learning' },
    );
    const summary = await transaction((client) => gameSummary(client), true);
    expect(summary).toMatchObject({ xp: 12, reviews: 1, today: { words: 1 }, streak: 1 });
    expect(summary.achievements.some((badge) => badge.key === 'first-step')).toBe(true);
  });
  test('free practice avoids both recent sessions and falls back when a word is explicitly requested', async () => {
    await answer(await start('typing', true, [words[0].id]), 'de fiets');
    await answer(await start('typing', true, [words[1].id]), 'het huis');
    let session = await start('typing', true);
    for (let index = 0; index < 3; index++) {
      expect([words[0].id, words[1].id]).not.toContain(session.question?.wordId);
      session = (await answer(session, 'wrong'))!.session;
    }
    await abandonSession(session.id);
    const focused = await start('typing', true, [words[1].id]);
    expect(focused.question?.wordId).toBe(words[1].id);
    const result = await answer(focused, 'het huis');
    expect(result?.session.wordMix).toMatchObject({ distinct: 1, recent: 1, recentDue: 0 });
    expect(await transaction(practiceHistory, true)).toMatchObject({
      sessions: 4,
      answers: 6,
      distinct: 5,
      repeats: 1,
      dueRepeats: 0,
    });
  });

  test('scheduled practice serves due cards first and varies new words within the daily allowance', async () => {
    await vocabularyRepository.import(
      validateWords([
        {
          id: 'study-fixture-verb',
          dutch: 'reizen',
          english: 'travel',
          pos: 'werkwoord',
          categories: ['Fixture'],
          frequencyRank: 40,
        },
        {
          id: 'study-fixture-phrase',
          dutch: 'hoe laat',
          english: 'what time',
          pos: 'expression',
          categories: ['Fixture'],
          frequencyRank: 41,
        },
      ]),
    );
    await answer(await start('typing', true, [words[0].id]), 'de fiets');
    await pool.query(
      "UPDATE vocabulary SET progress='learning', next_review=NOW() - INTERVAL '1 day' WHERE id=$1",
      [words[0].id],
    );
    await saveSettings({ newPerDay: 2 });
    let session = await start();
    expect(session.total).toBe(3);
    expect(session.question?.wordId).toBe(words[0].id);
    session = (await answer(session, 'de fiets'))!.session;
    const discovered = [session.question?.wordId];
    session = (await answer(session, 'wrong'))!.session;
    discovered.push(session.question?.wordId);
    expect(discovered).toEqual(
      expect.arrayContaining(['study-fixture-verb', 'study-fixture-phrase']),
    );
    const result = await answer(session, 'wrong');
    expect(result?.session.wordMix).toMatchObject({
      distinct: 3,
      recent: 1,
      recentDue: 1,
      groups: expect.arrayContaining([
        { label: 'Nouns', total: 1 },
        { label: 'Verbs', total: 1 },
        { label: 'Phrases', total: 1 },
      ]),
    });
  });
  test('an article correction during a saved session cannot schedule stale content', async () => {
    const session = await start();
    await vocabularyRepository.update(words[0].id, { article: 'het' });
    expect(await answer(session, 'de fiets')).toMatchObject({ correct: true, scheduled: false });
    expect(
      (await vocabularyRepository.all()).find((word) => word.id === words[0].id)?.reviewCount,
    ).toBe(0);
  });
  test('combos persist, reset after a mistake and never grow on a duplicate request', async () => {
    let session = await start();
    let result = await answer(session, 'de fiets');
    session = result!.session;
    const requestId = randomUUID();
    result = await answer(session, 'het huis', requestId);
    expect(result?.session).toMatchObject({ combo: 2, bestCombo: 2 });
    expect((await answer(session, 'het huis', requestId))?.session).toMatchObject({
      combo: 2,
      bestCombo: 2,
    });
    result = await answer(result!.session, 'wrong');
    expect(result?.session).toMatchObject({ combo: 0, bestCombo: 2 });
    expect(await getSession(session.id)).toMatchObject({ combo: 0, bestCombo: 2 });
  });
  test('lesson labels filter without overwriting personal levels and learned words are queryable', async () => {
    await vocabularyRepository.import([
      {
        ...words[0],
        usage: {
          level: 'B2',
          meaning: 'a bicycle',
          situation: 'A bike repair',
          example: { nl: 'Mijn fiets is kapot.', en: 'My bicycle is broken.' },
          cue: 'Remember de fiets.',
        },
      },
    ]);
    expect((await vocabularyRepository.all()).find((word) => word.id === words[0].id)?.level).toBe(
      'unassessed',
    );
    expect(await queryLibrary({ level: 'B2', practical: true })).toMatchObject({ total: 1 });
    const session = await start();
    await answer(session, 'de fiets');
    expect(await queryLibrary({ learned: true })).toMatchObject({ total: 1 });
  });
  test('mixed mode changes the last format for a word even in a one-word session', async () => {
    const ids = [words[0].id];
    await answer(await start('article', true, ids), 'de');
    const mixed = (await startSession(
      { mode: 'mixed', size: 1, direction: 'en-nl', ids, cram: true },
      randomUUID(),
    )) as StudySession;
    expect(mixed.question?.wordId).toBe(words[0].id);
    expect(['choice', 'meaning', 'recall', 'typing']).toContain(mixed.question?.kind);
  });
  test('word history counts successful days once and keeps the latest lapse visible', async () => {
    const ids = [words[0].id];
    for (const daysAgo of [2, 1, 0, 0]) {
      const session = await start('typing', true, ids);
      const requestId = randomUUID();
      await answer(session, 'de fiets', requestId);
      await pool.query('UPDATE review_events SET local_day=local_day-$2::int WHERE request_id=$1', [
        requestId,
        daysAgo,
      ]);
    }
    const session = await start('typing', true, ids);
    await answer(session, 'wrong');
    expect(await wordHistory(1)).toMatchObject({
      hasNext: false,
      words: [{ dutch: 'de fiets', attempts: 5, correct: 4, strongDays: 3, lastResult: 'again' }],
    });
  });
  test('concurrent answers accept one position exactly once', async () => {
    const session = await start();
    const results = await Promise.allSettled([
      answer(session, 'de fiets'),
      answer(session, 'de fiets'),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(
      (await pool.query('SELECT count(*)::int AS count FROM review_events')).rows[0].count,
    ).toBe(1);
  });
  test('recall requires revealing; wrong answers return a useful correction', async () => {
    const session = await start('recall');
    await expect(
      answerSession({
        id: session.id,
        position: 0,
        requestId: randomUUID(),
        answer: '',
        grade: 'good',
      }),
    ).rejects.toThrow('Reveal');
    const revealed = await revealSession(session.id, 0);
    expect(revealed?.question?.answer).toBe('de fiets');
    expect(revealed?.question?.intervals).toHaveProperty('again');
    await abandonSession(session.id);
    const typing = await start();
    expect(await answer(typing, 'het fiets')).toMatchObject({
      correct: false,
      expected: 'de fiets',
      xp: 2,
    });
  });
  test('free practice keeps scheduling intact and does not farm daily XP', async () => {
    let session = await start('typing', true, [words[0].id]);
    await answer(session, 'de fiets');
    await abandonSession(session.id);
    session = await start('typing', true, [words[0].id]);
    expect(await answer(session, 'de fiets')).toMatchObject({
      correct: true,
      xp: 0,
      scheduled: false,
    });
    expect(
      (await vocabularyRepository.all()).find((word) => word.dutch === 'fiets')?.reviewCount,
    ).toBe(0);
  });
  test('paused words are excluded and new words respect the daily limit', async () => {
    await saveSettings({ newPerDay: 0 });
    expect(await start()).toHaveProperty('empty', true);
    await vocabularyRepository.update(words[0].id, { suspended: true });
    const session = await start('typing', true);
    expect(session.total).toBe(4);
    expect(session.question?.wordId).not.toBe(words[0].id);
  });
  test('paged library searches escaped punctuation and clamps out-of-range pages', async () => {
    expect(await queryLibrary({ search: '%', pageSize: 2 })).toMatchObject({ total: 0 });
    expect(await queryLibrary({ search: 'house', pageSize: 2 })).toMatchObject({ total: 1 });
    expect(await queryLibrary({ page: 900, pageSize: 2 })).toMatchObject({ page: 3, total: 5 });
  });
  test('complete recovery restores progress, rewards, settings and a resumable session', async () => {
    const session = await start();
    await answer(session, 'de fiets');
    const backup = await exportArchive();
    await vocabularyRepository.update(words[0].id, { notes: 'temporary newer note' });
    await saveSettings({ dailyGoal: 25 });
    await restoreArchive(backup, 'RESTORE');
    expect(await getSession(session.id)).toMatchObject({ position: 1, xp: 12 });
    const summary = await transaction((client) => gameSummary(client), true);
    expect(summary).toMatchObject({ xp: 12, settings: { dailyGoal: 10 } });
    expect(
      (await vocabularyRepository.all()).find((word) => word.id === words[0].id)?.notes,
    ).not.toBe('temporary newer note');
  });
  test('malformed saved challenges are rejected before any recovery deletion', async () => {
    await start();
    const backup = await exportArchive();
    (backup.learning as any).study_sessions[0].items[0].choices = [{ unexpected: 'object' }];
    await expect(restoreArchive(backup, 'RESTORE')).rejects.toThrow('challenge format');
    expect(await vocabularyRepository.all()).toHaveLength(5);
  });
  test('invalid recovery rolls back all replacements and requires explicit confirmation', async () => {
    const backup = await exportArchive();
    await expect(restoreArchive(backup, 'yes')).rejects.toThrow('RESTORE');
    (backup.learning as any).review_events.push({ request_id: 'invalid' });
    await expect(restoreArchive(backup, 'RESTORE')).rejects.toThrow('Nothing was replaced');
    expect(await vocabularyRepository.all()).toHaveLength(5);
  });
});
