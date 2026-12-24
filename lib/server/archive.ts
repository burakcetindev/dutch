import { exerciseKinds } from '@/types/learning';
import { PoolClient } from 'pg';
import { mapWord, vocabularyColumns, vocabularyRepository } from '@/lib/repository';
import { validateWords, ValidationError } from '@/lib/validation';
import { transaction } from './transaction';
import { learnerSettings } from './game-progress';
import { studyOptions } from './study-sessions';

const tables = [
  {
    name: 'study_sessions',
    columns: [
      'id',
      'request_id',
      'mode',
      'options',
      'items',
      'position',
      'correct',
      'xp',
      'combo',
      'best_combo',
      'revealed',
      'status',
      'created_at',
      'updated_at',
    ],
    json: ['options', 'items'],
  },
  {
    name: 'review_events',
    columns: [
      'request_id',
      'word_id',
      'rating',
      'reviewed_at',
      'session_id',
      'exercise',
      'correct',
      'xp',
      'local_day',
      'scheduled',
    ],
    json: [],
  },
  {
    name: 'daily_word_rewards',
    columns: ['local_day', 'word_key', 'xp', 'correct', 'introduced'],
    json: [],
  },
  { name: 'achievements', columns: ['key', 'earned_at'], json: [] },
  { name: 'installed_packs', columns: ['id', 'version', 'installed_at'], json: [] },
] as const;

/** A single database snapshot includes private notes, settings and the complete activity ledger. */
export async function exportArchive() {
  return transaction(async (client) => {
    const words = await client.query(`SELECT ${vocabularyColumns} FROM vocabulary ORDER BY id`);
    const learning: Record<string, unknown> = { settings: await learnerSettings(client) };
    for (const table of tables) {
      const result = await client.query(`SELECT ${table.columns.join(',')} FROM ${table.name}`);
      learning[table.name] = result.rows;
    }
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      vocabulary: words.rows.map(mapWord),
      learning,
    };
  }, true);
}

function settings(input: Record<string, unknown>) {
  if (
    !input ||
    !Number.isInteger(input.dailyGoal) ||
    Number(input.dailyGoal) < 5 ||
    Number(input.dailyGoal) > 100 ||
    !Number.isInteger(input.newPerDay) ||
    Number(input.newPerDay) < 0 ||
    Number(input.newPerDay) > 50 ||
    typeof input.sound !== 'boolean' ||
    typeof input.timezone !== 'string'
  )
    throw new ValidationError('Invalid learner settings in recovery file.');
  try {
    new Intl.DateTimeFormat('en', { timeZone: input.timezone }).format();
  } catch {
    throw new ValidationError('Invalid recovery timezone.');
  }
  return input;
}

/** Full replacement is a deliberate recovery action; every deletion and insert rolls back together. */
export async function restoreArchive(input: unknown, confirmation: unknown) {
  if (confirmation !== 'RESTORE')
    throw new ValidationError(
      'Type RESTORE to replace the current collection and learning history.',
    );
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new ValidationError('Choose a complete version 2 recovery backup.');
  const backup = input as Record<string, any>;
  if (backup.version !== 2 || !Array.isArray(backup.vocabulary) || !backup.learning)
    throw new ValidationError(
      'Choose a complete version 2 recovery backup. Word-only files belong in Import.',
    );
  const words = backup.vocabulary.length ? validateWords(backup.vocabulary) : [];
  const configuration = settings(backup.learning.settings);
  for (const table of tables) {
    const rows = backup.learning[table.name];
    if (
      !Array.isArray(rows) ||
      rows.length > 100000 ||
      rows.some((row) => !row || typeof row !== 'object' || Array.isArray(row))
    )
      throw new ValidationError(`Invalid ${table.name} recovery records.`);
  }
  for (const session of backup.learning.study_sessions) {
    const options = studyOptions(session.options);
    if (session.mode !== options.mode) throw new ValidationError('Invalid saved session mode.');
    if (
      !Array.isArray(session.items) ||
      !session.items.length ||
      !['active', 'complete', 'abandoned'].includes(session.status) ||
      (session.status === 'complete' && session.position !== session.items.length) ||
      (session.status === 'active' && session.position >= session.items.length) ||
      session.items.length > 30 ||
      !Number.isInteger(session.position) ||
      session.position < 0 ||
      session.position > session.items.length
    )
      throw new ValidationError('Invalid saved practice session.');
    for (const item of session.items) {
      validateWords([item.word]);
      if (
        !exerciseKinds.includes(item.kind) ||
        (item.choices !== undefined &&
          (!Array.isArray(item.choices) ||
            item.choices.length > 4 ||
            item.choices.some(
              (choice: unknown) => typeof choice !== 'string' || choice.length > 512,
            ))) ||
        (['choice', 'meaning', 'article'].includes(item.kind) &&
          (!item.choices || item.choices.length < 2)) ||
        (item.kind === 'listening' && !item.word.audio) ||
        (item.kind === 'order' &&
          (!Array.isArray(item.tiles) ||
            item.tiles.length < 4 ||
            item.tiles.length > 10 ||
            item.tiles.some((tile: unknown) => typeof tile !== 'string' || tile.length > 180))) ||
        (item.sentence !== undefined &&
          (typeof item.sentence !== 'string' || item.sentence.length > 10000))
      )
        throw new ValidationError('Invalid saved challenge format.');
      if (
        typeof item.prompt !== 'string' ||
        typeof item.answer !== 'string' ||
        item.prompt.length > 10000 ||
        item.answer.length > 10000
      )
        throw new ValidationError('Invalid saved challenge.');
    }
  }
  return transaction(async (client) => {
    await learnerSettings(client, true);
    await client.query('SELECT pg_advisory_xact_lock(174321)');
    await client.query('DELETE FROM review_events');
    await client.query('DELETE FROM study_sessions');
    await client.query('DELETE FROM daily_word_rewards');
    await client.query('DELETE FROM achievements');
    await client.query('DELETE FROM installed_packs');
    await client.query('DELETE FROM vocabulary');
    if (words.length) await vocabularyRepository.import(words, client);
    await client.query(
      'UPDATE learner_settings SET daily_goal=$1,new_per_day=$2,timezone=$3,sound=$4,updated_at=clock_timestamp() WHERE id=1',
      [
        configuration.dailyGoal,
        configuration.newPerDay,
        configuration.timezone,
        configuration.sound,
      ],
    );
    for (const table of tables) await restoreTable(client, table, backup.learning[table.name]);
    return { success: true, restored: words.length };
  });
}

async function restoreTable(
  client: PoolClient,
  table: (typeof tables)[number],
  rows: Record<string, unknown>[],
) {
  for (const row of rows) {
    const values = table.columns.map((column) =>
      (table.json as readonly string[]).includes(column)
        ? JSON.stringify(row[column])
        : (row[column] ?? (['combo', 'best_combo'].includes(column) ? 0 : null)),
    );
    try {
      await client.query(
        `INSERT INTO ${table.name}(${table.columns.join(',')}) VALUES(${values.map((_, index) => `$${index + 1}`).join(',')})`,
        values,
      );
    } catch {
      throw new ValidationError(
        `Invalid or inconsistent ${table.name} recovery records. Nothing was replaced.`,
      );
    }
  }
}
