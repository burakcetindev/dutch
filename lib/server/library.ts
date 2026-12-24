import pool from '@/lib/db';
import { mapWord, vocabularyColumns } from '@/lib/repository';
import { categoryLabel } from '@/lib/stats';
import { ValidationError } from '@/lib/validation';

export interface LibraryQuery {
  search?: string;
  practical?: boolean;
  learned?: boolean;
  category?: string;
  level?: string;
  progress?: string;
  function?: string;
  starred?: boolean;
  suspended?: boolean;
  pack?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

/** Keep large collections in PostgreSQL; return only the visible page and filter metadata. */
export async function queryLibrary(query: LibraryQuery) {
  const clauses: string[] = [];
  const values: unknown[] = [];
  const parameter = (value: unknown) => {
    values.push(value);
    return `$${values.length}`;
  };
  if (query.practical) clauses.push('usage IS NOT NULL');
  if (query.learned)
    clauses.push(
      "EXISTS(SELECT 1 FROM daily_word_rewards r WHERE r.correct AND r.word_key = lower(regexp_replace(vocabulary.dutch, '^(de|het) ', '', 'i')))",
    );
  if (query.search) {
    if (query.search.length > 200)
      throw new ValidationError('Search must be at most 200 characters.');
    const escaped = query.search.trim().replace(/[\\%_]/g, '\\$&');
    const value = parameter(`%${escaped}%`);
    clauses.push(
      `(dutch ILIKE ${value} OR english ILIKE ${value} OR coalesce(example_nl,'') ILIKE ${value} OR coalesce(example_en,'') ILIKE ${value} OR coalesce(usage->'example'->>'nl','') ILIKE ${value} OR coalesce(usage->'example'->>'en','') ILIKE ${value} OR coalesce(usage->>'situation','') ILIKE ${value} OR coalesce(usage->>'meaning','') ILIKE ${value})`,
    );
  }
  if (query.category && query.category !== 'all')
    clauses.push(
      `EXISTS (SELECT 1 FROM unnest(categories) category WHERE lower(regexp_replace(btrim(category), '\\s+', ' ', 'g')) = ${parameter(categoryLabel(query.category).toLowerCase())})`,
    );
  if (query.level && query.level !== 'all')
    clauses.push(
      `coalesce(usage->>'level',level) = ANY(${parameter(query.level.includes('-') ? [query.level, ...query.level.split('-')] : [query.level])}::text[])`,
    );
  if (query.progress && query.progress !== 'all')
    clauses.push(`progress = ${parameter(query.progress)}`);
  if (query.function && query.function !== 'all')
    clauses.push(`${parameter(query.function)} = ANY(functions)`);
  if (query.starred) clauses.push('starred = TRUE');
  if (query.suspended) clauses.push('suspended = TRUE');
  if (query.pack && query.pack !== 'all') clauses.push(`pack_id = ${parameter(query.pack)}`);
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const count = await pool.query(`SELECT count(*)::int AS total FROM vocabulary ${where}`, values);
  const total = count.rows[0].total as number;
  const pageSize = Math.min(48, Math.max(1, Math.floor(query.pageSize || 24)));
  const page = Math.min(
    Math.max(1, Math.floor(query.page || 1)),
    Math.max(1, Math.ceil(total / pageSize)),
  );
  const order =
    query.sort === 'recent'
      ? 'created_at DESC, id'
      : query.sort === 'frequency'
        ? 'frequency_rank ASC NULLS LAST, lower(dutch), id'
        : query.sort === 'due'
          ? 'next_review ASC NULLS FIRST, lower(dutch), id'
          : query.sort === 'level'
            ? 'level, lower(dutch), id'
            : query.sort === 'alphabetical'
              ? 'lower(dutch) COLLATE "C", id'
              : `CASE WHEN usage IS NOT NULL THEN 0 ELSE 1 END, usage->>'level' ASC NULLS LAST, CASE WHEN usage->>'situation' = ANY(categories) THEN 1 ELSE 0 END, frequency_rank ASC NULLS LAST, lower(dutch), id`;
  const result = await pool.query(
    `SELECT ${vocabularyColumns} FROM vocabulary ${where} ORDER BY ${order} LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, pageSize, (page - 1) * pageSize],
  );
  return {
    vocabulary: result.rows.map(mapWord),
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  };
}

export async function collectionSummary() {
  const [totals, topics, levels, functions, trail] = await Promise.all([
    pool.query(
      `SELECT count(*)::int AS total, count(*) FILTER(WHERE progress='new' AND NOT suspended)::int AS new, count(*) FILTER(WHERE progress='learning')::int AS learning, count(*) FILTER(WHERE progress='mastered')::int AS mastered, count(*) FILTER(WHERE NOT suspended AND progress<>'new' AND (next_review IS NULL OR next_review <= NOW()))::int AS due, count(*) FILTER(WHERE starred)::int AS starred, count(*) FILTER(WHERE suspended)::int AS suspended, count(*) FILTER(WHERE (article IN ('de','het') OR pos ~ '^noun[ ,·]+(de|het)') AND NOT suspended)::int AS articles FROM vocabulary`,
    ),
    pool.query(
      'SELECT initcap(lower(btrim(category))) AS label, count(DISTINCT id)::int AS count FROM vocabulary CROSS JOIN LATERAL unnest(categories) category GROUP BY lower(btrim(category)) ORDER BY count DESC',
    ),
    pool.query(
      'SELECT level, count(*)::int AS count FROM vocabulary GROUP BY level ORDER BY level',
    ),
    pool.query('SELECT DISTINCT unnest(functions) AS function FROM vocabulary ORDER BY function'),
    pool.query(
      `SELECT usage->>'level' AS level,count(*)::int AS total,count(*) FILTER(WHERE progress='learning')::int AS learning,count(*) FILTER(WHERE progress='mastered')::int AS mastered,count(*) FILTER(WHERE review_count>0)::int AS reviewed FROM vocabulary WHERE usage IS NOT NULL GROUP BY usage->>'level'`,
    ),
  ]);
  return {
    ...totals.rows[0],
    trail: trail.rows,
    byCategory: Object.fromEntries(topics.rows.map((row) => [categoryLabel(row.label), row.count])),
    byLevel: Object.fromEntries(levels.rows.map((row) => [row.level, row.count])),
    options: {
      categories: topics.rows.map((row) => categoryLabel(row.label)).sort(),
      levels: levels.rows.map((row) => row.level),
      functions: functions.rows.map((row) => row.function),
    },
  };
}
