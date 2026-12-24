import type { PoolClient } from 'pg';
import type { StudyItem, StudyOptions } from '@/types/learning';
import { mapWord, vocabularyColumns } from '@/lib/repository';
import {
  clozeSentence,
  makeStudyItem,
  mixExercises,
  sentenceForOrdering,
} from '@/lib/learning/exercises';

/** Select available words and snapshot a varied set of supported exercises. */
export async function buildDeck(
  client: PoolClient,
  options: StudyOptions,
  day: string,
  newPerDay: number,
): Promise<StudyItem[]> {
  const introduced = await client.query(
    'SELECT count(*)::int AS count FROM daily_word_rewards WHERE local_day=$1 AND introduced',
    [day],
  );
  const newLimit = Math.max(0, newPerDay - introduced.rows[0].count);
  const values: unknown[] = [];
  const clauses = ['NOT suspended'];
  const param = (value: unknown) => {
    values.push(value);
    return `$${values.length}`;
  };
  if (options.category && options.category !== 'all')
    clauses.push(
      `EXISTS(SELECT 1 FROM unnest(categories) category WHERE lower(btrim(category)) = ${param(options.category.toLowerCase())})`,
    );
  if (options.practical) clauses.push('usage IS NOT NULL');
  if (options.starred) clauses.push('starred');
  if (options.level && options.level !== 'all')
    clauses.push(
      `coalesce(usage->>'level',level) = ANY(${param(options.level.includes('-') ? [options.level, ...options.level.split('-')] : [options.level])}::text[])`,
    );
  if (options.ids?.length) clauses.push(`id = ANY(${param(options.ids)}::text[])`);
  if (options.mode === 'article')
    clauses.push("(article IN ('de','het') OR pos ~ '^noun[ ,·]+(de|het)( |$|,)')");
  if (options.mode === 'listening') clauses.push('audio IS NOT NULL');
  if (options.mode === 'cloze' || options.mode === 'order')
    clauses.push(
      "coalesce(usage->'personalExample'->>'nl',usage->'example'->>'nl',example_nl,'') <> ''",
    );
  if (!options.cram)
    clauses.push("(progress='new' OR next_review IS NULL OR next_review <= NOW())");
  // New words are selected by corpus frequency, not by alphabetic accident.
  const order = options.cram
    ? 'random()'
    : "CASE WHEN progress='new' THEN 1 ELSE 0 END, next_review ASC NULLS FIRST, frequency_rank ASC NULLS LAST, review_count, id";
  const result = await client.query(
    `SELECT ${vocabularyColumns} FROM vocabulary WHERE ${clauses.join(' AND ')} ORDER BY ${order} LIMIT 500`,
    values,
  );
  let newCount = 0;
  const chosen = result.rows
    .map(mapWord)
    .filter((word) => options.mode !== 'cloze' || clozeSentence(word))
    .filter((word) => options.mode !== 'order' || sentenceForOrdering(word))
    .filter((word) => options.cram || word.progress !== 'new' || newCount++ < newLimit)
    .slice(0, options.size);
  if (!chosen.length) return [];
  const alternatives = await client.query(
    `SELECT ${vocabularyColumns} FROM vocabulary WHERE NOT suspended ORDER BY frequency_rank NULLS LAST, id LIMIT 200`,
  );
  const distractors = alternatives.rows.map(mapWord);
  const recent =
    options.mode === 'mixed'
      ? await client.query(
          'SELECT DISTINCT ON (word_id) word_id,exercise FROM review_events WHERE word_id=ANY($1::text[]) ORDER BY word_id,reviewed_at DESC,request_id DESC',
          [chosen.map((word) => word.id)],
        )
      : { rows: [] };
  const previousKinds = new Map<string, string>(
    recent.rows.map((row) => [row.word_id, row.exercise]),
  );
  const seed = Math.floor(Math.random() * 10000);
  return options.mode === 'mixed'
    ? mixExercises(chosen, options, distractors, previousKinds, seed)
    : chosen.map((word, index) => makeStudyItem(word, options, seed + index, distractors));
}
