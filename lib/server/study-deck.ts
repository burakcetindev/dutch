import type { PoolClient } from 'pg';
import type { StudyItem, StudyOptions } from '@/types/learning';
import { recentPractice } from './practice-history';
import { chooseVariedWords } from '@/lib/learning/word-variety';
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
  const recency = new Map<string, number>();
  for (const [index, items] of (await recentPractice(client, 2)).entries()) {
    for (const item of items) {
      if (!recency.has(item.word.id)) recency.set(item.word.id, 2 - index);
    }
  }
  // Prefer words outside the recent decks before bounding the candidate pool.
  // Due reviews keep their existing ordering and get first claim on every slot.
  const recencyOrder = recency.size
    ? `CASE WHEN id = ANY(${param([...recency].filter(([, rank]) => rank === 2).map(([id]) => id))}::text[]) THEN 2
             WHEN id = ANY(${param([...recency.keys()])}::text[]) THEN 1 ELSE 0 END`
    : undefined;
  const order = options.cram
    ? [recencyOrder, 'random()'].filter(Boolean).join(', ')
    : [
        "CASE WHEN progress='new' THEN 1 ELSE 0 END",
        "CASE WHEN progress <> 'new' THEN next_review END ASC NULLS FIRST",
        recencyOrder && `CASE WHEN progress='new' THEN ${recencyOrder} ELSE 0 END`,
        'frequency_rank ASC NULLS LAST',
        'review_count',
        'id',
      ]
        .filter(Boolean)
        .join(', ');
  const result = await client.query(
    `SELECT ${vocabularyColumns} FROM vocabulary WHERE ${clauses.join(' AND ')} ORDER BY ${order} LIMIT 500`,
    values,
  );
  const eligible = result.rows
    .map(mapWord)
    .filter((word) => options.mode !== 'cloze' || clozeSentence(word))
    .filter((word) => options.mode !== 'order' || sentenceForOrdering(word));
  const reviews = options.cram
    ? []
    : eligible.filter((word) => word.progress !== 'new').slice(0, options.size);
  const remaining = options.size - reviews.length;
  const discovery = options.cram ? eligible : eligible.filter((word) => word.progress === 'new');
  const chosen = [
    ...reviews,
    ...chooseVariedWords(
      discovery,
      options.cram ? remaining : Math.min(newLimit, remaining),
      recency,
      reviews,
    ),
  ];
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
  const items =
    options.mode === 'mixed'
      ? mixExercises(chosen, options, distractors, previousKinds, seed)
      : chosen.map((word, index) => makeStudyItem(word, options, seed + index, distractors));
  return items.map((item, index) => ({
    ...item,
    selection: { recent: recency.has(item.word.id), review: index < reviews.length },
  }));
}
