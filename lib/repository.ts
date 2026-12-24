import { PoolClient, QueryResultRow } from 'pg';
import pool from './db';
import { VocabularyWord } from '@/types/vocabulary';
import { ConflictError } from './errors';
export { ConflictError } from './errors';
import { ReviewRating } from './review';
import { scheduleFSRS } from './learning/scheduler';

export const vocabularyColumns =
  'id, dutch, english, pos, level, categories, functions, contexts, example_nl, example_en, progress, practice, notes, grammar_present, grammar_past, grammar_future, grammar_separable, created_at, updated_at, last_reviewed, next_review, interval_days, review_count, article, meanings, source, frequency_rank, pack_id, starred, suspended, fsrs_card, forms, audio, usage';
const columns = vocabularyColumns;
const dateString = (value: Date | string | null) =>
  value ? new Date(value).toISOString() : undefined;

/** Map database rows consistently, preserving partial examples and all learning data. */
export function mapWord(row: QueryResultRow): VocabularyWord {
  return {
    id: row.id,
    dutch: row.dutch,
    english: row.english,
    pos: row.pos || '',
    usage: row.usage || undefined,
    audio: row.audio || undefined,
    forms: row.forms || undefined,
    article: row.article || undefined,
    meanings: row.meanings || [],
    source: row.source || undefined,
    frequencyRank: row.frequency_rank || undefined,
    packId: row.pack_id || undefined,
    starred: !!row.starred,
    suspended: !!row.suspended,
    fsrsCard: row.fsrs_card || undefined,
    level: row.level,
    categories: row.categories || [],
    functions: row.functions || [],
    contexts: row.contexts || [],
    example: { nl: row.example_nl || '', en: row.example_en || '' },
    grammar: {
      present: row.grammar_present || '',
      past: row.grammar_past || '',
      future: row.grammar_future || '',
      separable: !!row.grammar_separable,
    },
    progress: row.progress || 'new',
    practice: row.practice || [],
    notes: row.notes || '',
    createdAt: dateString(row.created_at),
    updatedAt: dateString(row.updated_at),
    lastReviewed: dateString(row.last_reviewed),
    nextReview: dateString(row.next_review),
    intervalDays: row.interval_days,
    reviewCount: row.review_count,
  };
}

const union = (a: string[] = [], b: string[] = []) => [
  ...new Map([...a, ...b].map((s) => [s.toLocaleLowerCase('nl'), s])).values(),
];

/** Enrich existing entries without overwriting translations, notes, or learning history. */
export function mergeWord(existing: VocabularyWord, incoming: VocabularyWord): VocabularyWord {
  const example =
    existing.example?.nl || existing.example?.en ? existing.example : incoming.example;
  const extraExample =
    incoming.example?.nl && incoming.example?.en && incoming.example.nl !== example?.nl
      ? [`${incoming.example.nl} | ${incoming.example.en}`]
      : [];
  return {
    ...existing,
    usage:
      incoming.usage && (incoming.usage.edition || 0) > (existing.usage?.edition || 0)
        ? {
            ...incoming.usage,
            ...(existing.usage?.personalExample
              ? { personalExample: existing.usage.personalExample }
              : {}),
          }
        : existing.usage || incoming.usage,
    pos:
      existing.pos === 'word' && existing.packId === 'situations'
        ? incoming.pos || existing.pos
        : existing.pos || incoming.pos,
    forms:
      existing.forms || incoming.forms
        ? { ...(incoming.forms || {}), ...(existing.forms || {}) }
        : undefined,
    audio: existing.audio || incoming.audio,
    article: existing.article || incoming.article,
    meanings: union(existing.meanings, incoming.meanings),
    source: existing.source || incoming.source,
    frequencyRank: existing.frequencyRank || incoming.frequencyRank,
    packId: existing.packId || incoming.packId,
    notes: existing.notes || incoming.notes,
    categories: union(existing.categories, incoming.categories),
    functions: union(existing.functions, incoming.functions),
    contexts: union(existing.contexts, incoming.contexts),
    practice: union(existing.practice, [...(incoming.practice || []), ...extraExample]),
    example,
    grammar: {
      present: existing.grammar?.present || incoming.grammar?.present || '',
      past: existing.grammar?.past || incoming.grammar?.past || '',
      future: existing.grammar?.future || incoming.grammar?.future || '',
      separable: existing.grammar?.separable || incoming.grammar?.separable || false,
    },
  };
}

/** PostgreSQL is the single source of truth for words and review scheduling. */
export class VocabularyRepository {
  async all(): Promise<VocabularyWord[]> {
    const result = await pool.query(
      `SELECT ${columns} FROM vocabulary ORDER BY dutch COLLATE "C", id`,
    );
    return result.rows.map(mapWord);
  }

  async import(words: VocabularyWord[], external?: PoolClient) {
    const work = async (client: PoolClient) => {
      // One lock for imports avoids insert races and reversed-batch deadlocks.
      await client.query('SELECT pg_advisory_xact_lock(174321)');
      const counts = { inserted: 0, updated: 0, skipped: 0 };
      for (const word of words) {
        const found = await client.query(
          `SELECT ${columns} FROM vocabulary WHERE lower(btrim(dutch)) = lower(btrim($1)) FOR UPDATE`,
          [word.dutch],
        );
        if (found.rows.length) {
          const existing = mapWord(found.rows[0]);
          const merged = mergeWord(existing, word);
          if (JSON.stringify(merged) === JSON.stringify(existing)) {
            counts.skipped++;
            continue;
          }
          await this.write(client, existing.id, merged);
          counts.updated++;
        } else {
          await client.query(
            `INSERT INTO vocabulary (${columns}) VALUES (${Array.from({ length: columns.split(', ').length }, (_, i) => `$${i + 1}`).join(',')})`,
            this.values(word),
          );
          counts.inserted++;
        }
      }
      return counts;
    };
    return external ? work(external) : this.transaction(work);
  }

  async update(id: string, updates: Partial<VocabularyWord>, expectedUpdatedAt?: string) {
    return this.transaction(async (client) => {
      const found = await client.query(
        `SELECT ${columns} FROM vocabulary WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (!found.rows.length) return undefined;
      const existing = mapWord(found.rows[0]);
      if (expectedUpdatedAt && existing.updatedAt !== expectedUpdatedAt)
        throw new ConflictError('This word changed in another window. Refresh before editing.');
      const word = { ...existing, ...updates };
      if (updates.progress) {
        word.lastReviewed = new Date().toISOString();
        word.nextReview = updates.progress === 'new' ? undefined : word.lastReviewed;
        word.intervalDays = 0;
        word.fsrsCard = undefined;
      }
      return this.write(client, id, word);
    });
  }

  async review(id: string, rating: ReviewRating, requestId: string) {
    return this.transaction(async (client) => {
      const found = await client.query(
        `SELECT ${columns} FROM vocabulary WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (!found.rows.length) return undefined;
      const word = mapWord(found.rows[0]);
      const event = await client.query(
        'INSERT INTO review_events (request_id, word_id, rating) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING request_id',
        [requestId, id, rating],
      );
      if (!event.rowCount) {
        const existing = await client.query(
          'SELECT word_id, rating FROM review_events WHERE request_id = $1',
          [requestId],
        );
        if (existing.rows[0].word_id !== id || existing.rows[0].rating !== rating)
          throw new ConflictError('Review request was already used.');
        return word;
      }
      return this.write(client, id, { ...word, ...(await scheduleFSRS(word, rating)) });
    });
  }

  async delete(id: string) {
    const result = await pool.query('DELETE FROM vocabulary WHERE id = $1 RETURNING id', [id]);
    return !!result.rowCount;
  }

  private values(w: VocabularyWord) {
    return [
      w.id,
      w.dutch,
      w.english,
      w.pos,
      w.level,
      w.categories,
      w.functions || [],
      w.contexts || [],
      w.example?.nl || '',
      w.example?.en || '',
      w.progress,
      w.practice || [],
      w.notes || '',
      w.grammar?.present || '',
      w.grammar?.past || '',
      w.grammar?.future || '',
      w.grammar?.separable || false,
      w.createdAt || new Date().toISOString(),
      new Date(Math.max(Date.now(), (Date.parse(w.updatedAt || '') || 0) + 1)).toISOString(),
      w.lastReviewed || null,
      w.nextReview || null,
      w.intervalDays || 0,
      w.reviewCount || 0,
      w.article || null,
      w.meanings || [],
      w.source ? JSON.stringify(w.source) : null,
      w.frequencyRank || null,
      w.packId || null,
      !!w.starred,
      !!w.suspended,
      w.fsrsCard ? JSON.stringify(w.fsrsCard) : null,
      w.forms ? JSON.stringify(w.forms) : null,
      w.audio ? JSON.stringify(w.audio) : null,
      w.usage ? JSON.stringify(w.usage) : null,
    ];
  }

  private async write(client: PoolClient, id: string, word: VocabularyWord) {
    const allNames = columns.split(', ');
    const names = allNames.filter((name) => name !== 'id' && name !== 'created_at');
    const allValues = this.values({ ...word, id });
    const values = [id, ...names.map((name) => allValues[allNames.indexOf(name)])];
    const result = await client.query(
      `UPDATE vocabulary SET ${names.map((name, i) => `${name} = $${i + 2}`).join(', ')} WHERE id = $1 RETURNING ${columns}`,
      values,
    );
    return mapWord(result.rows[0]);
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
export const vocabularyRepository = new VocabularyRepository();
