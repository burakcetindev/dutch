import { WordHistoryPage } from '@/types/learning';
import { wordLabel } from '@/lib/learning/labels';
import { transaction } from './transaction';

export const historyPageSize = 8;

export async function wordHistory(page: number): Promise<WordHistoryPage> {
  return transaction(async (client) => {
    const { rows } = await client.query(
      `WITH history AS (
        SELECT word_id, count(*)::int AS attempts, count(*) FILTER (WHERE correct)::int AS correct,
          count(DISTINCT local_day) FILTER (WHERE correct AND rating IN ('good','easy'))::int AS strong_days,
          max(reviewed_at) AS last_practised
        FROM review_events
        WHERE correct IS NOT NULL AND word_id IS NOT NULL
        GROUP BY word_id
      )
      SELECT v.id, v.dutch, v.english, v.article, v.pos, v.audio, h.*, recent.items
      FROM history h
      JOIN vocabulary v ON v.id=h.word_id
      CROSS JOIN LATERAL (
        SELECT jsonb_agg(jsonb_build_object('day', local_day, 'exercise', exercise, 'rating', rating)
                         ORDER BY reviewed_at DESC, request_id DESC) AS items
        FROM (
          SELECT local_day, exercise, rating, reviewed_at, request_id
          FROM review_events
          WHERE word_id=v.id AND correct IS NOT NULL
          ORDER BY reviewed_at DESC, request_id DESC LIMIT 5
        ) attempts
      ) recent
      ORDER BY h.last_practised DESC, v.id LIMIT $1 OFFSET $2`,
      [historyPageSize + 1, (page - 1) * historyPageSize],
    );
    return {
      words: rows.slice(0, historyPageSize).map((row) => ({
        id: row.id,
        dutch: wordLabel(row),
        english: row.english,
        audio: row.audio || undefined,
        attempts: row.attempts,
        correct: row.correct,
        strongDays: row.strong_days,
        lastResult: row.items[0].rating,
        lastPractised: row.last_practised.toISOString(),
        recent: row.items,
      })),
      hasNext: rows.length > historyPageSize,
    };
  }, true);
}
