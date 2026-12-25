import { PoolClient } from 'pg';
import { GameSummary, LearnerSettings } from '@/types/learning';
import {
  achievementDefinitions,
  levelProgress,
  localDay,
  streaks,
} from '@/lib/learning/achievements';
import { transaction } from './transaction';
import { ValidationError } from '@/lib/validation';

export async function learnerSettings(client: PoolClient, lock = false): Promise<LearnerSettings> {
  const result = await client.query(
    `SELECT daily_goal, new_per_day, timezone, sound FROM learner_settings WHERE id = 1${lock ? ' FOR UPDATE' : ''}`,
  );
  const row = result.rows[0];
  return {
    dailyGoal: row.daily_goal,
    newPerDay: row.new_per_day,
    timezone: row.timezone,
    sound: row.sound,
  };
}

export async function saveSettings(input: Record<string, unknown>) {
  return transaction(async (client) => {
    const current = await learnerSettings(client, true);
    const goal = input.dailyGoal ?? current.dailyGoal;
    const fresh = input.newPerDay ?? current.newPerDay;
    if (!Number.isInteger(goal) || Number(goal) < 5 || Number(goal) > 100)
      throw new ValidationError('Daily goal must be between 5 and 100 words.');
    if (!Number.isInteger(fresh) || Number(fresh) < 0 || Number(fresh) > 50)
      throw new ValidationError('New words per day must be between 0 and 50.');
    const timezone = input.timezone ?? current.timezone;
    if (typeof timezone !== 'string' || timezone.length > 100)
      throw new ValidationError('Choose a valid timezone.');
    try {
      new Intl.DateTimeFormat('en', { timeZone: timezone }).format();
    } catch {
      throw new ValidationError('Choose a valid timezone.');
    }
    const sound = input.sound ?? current.sound;
    if (typeof sound !== 'boolean')
      throw new ValidationError('Sound preference must be a boolean.');
    await client.query(
      'UPDATE learner_settings SET daily_goal=$1,new_per_day=$2,timezone=$3,sound=$4,updated_at=clock_timestamp() WHERE id=1',
      [goal, fresh, timezone, sound],
    );
    return { dailyGoal: Number(goal), newPerDay: Number(fresh), timezone, sound };
  });
}

/** Rewards are capped per word and local day, including after delete/re-import. */
export async function awardXP(
  client: PoolClient,
  day: string,
  wordKey: string,
  correct: boolean,
  introduced: boolean,
  exercise: string,
) {
  const base = correct ? (exercise === 'recall' ? 8 : 12) : 2;
  const existing = await client.query(
    'SELECT xp,correct FROM daily_word_rewards WHERE local_day=$1 AND word_key=$2 FOR UPDATE',
    [day, wordKey],
  );
  const old = existing.rows[0];
  const next = Math.max(old?.xp || 0, base);
  await client.query(
    `INSERT INTO daily_word_rewards(local_day,word_key,xp,correct,introduced) VALUES($1,$2,$3,$4,$5) ON CONFLICT(local_day,word_key) DO UPDATE SET xp=greatest(daily_word_rewards.xp,excluded.xp),correct=daily_word_rewards.correct OR excluded.correct,introduced=daily_word_rewards.introduced OR excluded.introduced`,
    [day, wordKey, next, correct, introduced],
  );
  return next - (old?.xp || 0);
}

export async function gameSummary(client: PoolClient, now = new Date()): Promise<GameSummary> {
  const settings = await learnerSettings(client);
  const today = localDay(now, settings.timezone);
  const activity = await client.query(
    `SELECT local_day::text AS day,count(*)::int AS reviews,count(*) FILTER(WHERE correct)::int AS correct,sum(xp)::int AS xp,count(*) FILTER(WHERE exercise='article' AND correct)::int AS articles FROM review_events WHERE local_day IS NOT NULL GROUP BY local_day ORDER BY local_day`,
  );
  const rewards = await client.query(
    'SELECT local_day::text AS day,count(*)::int AS words,count(*) FILTER (WHERE introduced)::int AS introduced FROM daily_word_rewards GROUP BY local_day',
  );
  const wordsByDay = new Map(rewards.rows.map((row) => [row.day, row.words]));
  const days = activity.rows.map((row) => ({ ...row, words: wordsByDay.get(row.day) || 0 }));
  const totals = await client.query(
    `SELECT count(*)::int AS reviews,count(*) FILTER(WHERE correct)::int AS correct,count(correct)::int AS graded,count(*) FILTER(WHERE exercise='article' AND correct)::int AS articles FROM review_events`,
  );
  const learned = await client.query(
    'SELECT count(DISTINCT word_key)::int AS learned FROM daily_word_rewards WHERE correct',
  );
  const achievements = await client.query(
    'SELECT key,earned_at FROM achievements ORDER BY earned_at',
  );
  const active = await client.query(
    "SELECT id,mode,position,jsonb_array_length(items) AS total FROM study_sessions WHERE status='active' LIMIT 1",
  );
  const xp = days.reduce((sum, day) => sum + day.xp, 0);
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(Date.parse(today) - (6 - index) * 86400000).toISOString().slice(0, 10);
    return (
      days.find((item) => item.day === day) || { day, words: 0, reviews: 0, correct: 0, xp: 0 }
    );
  });
  return {
    settings,
    newWordsRemaining: Math.max(
      0,
      settings.newPerDay - (rewards.rows.find((row) => row.day === today)?.introduced || 0),
    ),
    xp,
    ...levelProgress(xp),
    ...streaks(
      days.map((day) => day.day),
      today,
    ),
    today: week[6],
    week,
    reviews: totals.rows[0].reviews,
    accuracy: totals.rows[0].graded
      ? Math.round((totals.rows[0].correct / totals.rows[0].graded) * 100)
      : 0,
    learned: learned.rows[0].learned,
    achievements: achievements.rows.map((row) => ({
      key: row.key,
      earnedAt: row.earned_at.toISOString(),
    })),
    activeSession: active.rows[0],
  };
}

export async function unlockAchievements(client: PoolClient) {
  const summary = await gameSummary(client);
  const extra = await client.query(
    `SELECT count(*) FILTER (WHERE exercise='article' AND correct)::int AS articles,
       count(*) FILTER (WHERE exercise='cloze' AND correct)::int AS cloze,
       count(*) FILTER (WHERE exercise='listening' AND correct)::int AS listening,
       count(DISTINCT exercise) FILTER (WHERE correct)::int AS formats
       FROM review_events`,
  );
  const perfect = await client.query(
    "SELECT count(*)::int AS perfect FROM study_sessions WHERE status='complete' AND correct=jsonb_array_length(items) AND correct>=5",
  );
  const metrics = {
    ...summary,
    ...extra.rows[0],
    perfect: perfect.rows[0].perfect,
  };
  const unlocked: string[] = [];
  for (const badge of achievementDefinitions) {
    if (metrics[badge.metric] >= badge.target) {
      const result = await client.query(
        'INSERT INTO achievements(key) VALUES($1) ON CONFLICT DO NOTHING RETURNING key',
        [badge.key],
      );
      if (result.rowCount) unlocked.push(badge.key);
    }
  }
  return unlocked;
}
