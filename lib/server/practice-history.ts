import type { PoolClient } from 'pg';
import type { PracticeHistory, StudyItem } from '@/types/learning';
import { summarizeWordMix } from '@/lib/learning/word-variety';

/** Use answered positions so skipping or abandoning a deck doesn't count unseen words. */
export async function recentPractice(client: PoolClient, limit: number): Promise<StudyItem[][]> {
  const { rows } = await client.query<{ items: StudyItem[]; position: number }>(
    `SELECT items, position FROM study_sessions
     WHERE position > 0 ORDER BY created_at DESC, id DESC LIMIT $1`,
    [limit],
  );
  return rows.map(({ items, position }) => items.slice(0, position));
}

export async function practiceHistory(client: PoolClient): Promise<PracticeHistory> {
  const recent = await recentPractice(client, 7);
  const window = recent.slice(0, 5);
  let repeats = 0;
  let dueRepeats = 0;
  let dueTracking = true;
  for (const [index, session] of window.entries()) {
    const previous = new Set(
      recent
        .slice(index + 1, index + 3)
        .flat()
        .map(({ word }) => word.id),
    );
    for (const { word, selection } of session) {
      // New decks record recency before starting, even if the history changes later.
      if (!(selection?.recent ?? previous.has(word.id))) continue;
      repeats++;
      if (selection?.review) dueRepeats++;
      if (!selection) dueTracking = false;
    }
  }
  const { distinct, groups, topics } = summarizeWordMix(window.flat());
  return {
    sessions: window.length,
    answers: window.reduce((total, session) => total + session.length, 0),
    distinct,
    groups,
    topics,
    repeats,
    ...(dueTracking ? { dueRepeats } : {}),
  };
}
