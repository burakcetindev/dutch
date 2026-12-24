import { contextExample, wordPair } from '@/lib/learning/context';
import { QueryResultRow } from 'pg';
import { randomUUID } from 'crypto';
import { mapWord, vocabularyColumns } from '@/lib/repository';
import { ValidationError, levels } from '@/lib/validation';
import { ConflictError } from '@/lib/repository';
import {
  StudyItem,
  StudyOptions,
  StudySession,
  PublicQuestion,
  AnswerResult,
  Grade,
} from '@/types/learning';
import {
  makeStudyItem,
  gradeAnswer,
  clozeSentence,
  variedMode,
  mixedModeCount,
} from '@/lib/learning/exercises';
import { localDay } from '@/lib/learning/achievements';
import { normalizeAnswer, wordLabel } from '@/lib/learning/labels';
import { reviewIntervals, scheduleFSRS } from '@/lib/learning/scheduler';
import { transaction } from './transaction';
import { awardXP, learnerSettings, unlockAchievements } from './game-progress';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function requireUUID(value: unknown): string {
  if (typeof value !== 'string' || !uuidPattern.test(value))
    throw new ValidationError('A valid unique request or session ID is required.');
  return value;
}
export function studyOptions(input: unknown): StudyOptions {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new ValidationError('Choose valid study options.');
  const raw = input as Record<string, unknown>;
  if (
    !['mixed', 'recall', 'typing', 'choice', 'article', 'listening', 'cloze'].includes(
      String(raw.mode),
    )
  )
    throw new ValidationError('Choose a study mode.');
  const size = raw.size ?? 10;
  if (!Number.isInteger(size) || Number(size) < 1 || Number(size) > 30)
    throw new ValidationError('A session must contain between 1 and 30 challenges.');
  for (const key of ['practical', 'starred'])
    if (raw[key] !== undefined && typeof raw[key] !== 'boolean')
      throw new ValidationError('Invalid lesson filter.');
  const direction = raw.direction ?? 'nl-en';
  if (!['nl-en', 'en-nl'].includes(String(direction)))
    throw new ValidationError('Choose a valid direction.');
  if (raw.cram !== undefined && typeof raw.cram !== 'boolean')
    throw new ValidationError('Invalid free practice option.');
  if (raw.category !== undefined && (typeof raw.category !== 'string' || raw.category.length > 100))
    throw new ValidationError('Invalid topic.');
  if (raw.level && raw.level !== 'all' && !levels.includes(raw.level as any))
    throw new ValidationError('Invalid learning level.');
  if (
    raw.ids !== undefined &&
    (!Array.isArray(raw.ids) ||
      raw.ids.length > 30 ||
      raw.ids.some((id) => typeof id !== 'string' || id.length > 255))
  )
    throw new ValidationError('Choose at most 30 word IDs.');
  return {
    mode: raw.mode as StudyOptions['mode'],
    size: Number(size),
    direction: direction as StudyOptions['direction'],
    category: raw.category as string,
    level: raw.level as string,
    cram: !!raw.cram,
    ids: raw.ids as string[] | undefined,
    practical: raw.practical === true,
    starred: raw.starred === true,
  };
}

async function publicSession(row: QueryResultRow): Promise<StudySession> {
  const items = row.items as StudyItem[];
  const item = row.status === 'active' ? items[row.position] : undefined;
  let question: PublicQuestion | undefined;
  if (item) {
    question = {
      wordId: item.word.id,
      kind: item.kind,
      prompt: item.prompt,
      choices: item.choices,
      sentence: item.sentence,
      pos: item.word.pos,
      level: item.word.usage?.level || item.word.level,
      audio: item.kind === 'listening' ? item.word.audio : undefined,
    };
    if (row.revealed && item.kind === 'recall') {
      question.answer = item.answer;
      question.example = contextExample(item.word);
      question.pair = wordPair(item.word);
      question.intervals = row.options.cram
        ? { again: 'Practice', hard: 'Practice', good: 'Practice', easy: 'Practice' }
        : await reviewIntervals(item.word);
    }
  }
  return {
    id: row.id,
    mode: row.mode,
    combo: row.combo || 0,
    bestCombo: row.best_combo || 0,
    position: row.position,
    total: items.length,
    correct: row.correct,
    xp: row.xp,
    status: row.status,
    question,
    missedIds: [],
    options: row.options,
  };
}

export async function getSession(id: string) {
  return transaction(async (client) => {
    const result = await client.query(
      'SELECT id,mode,options,items,position,correct,xp,revealed,status,combo,best_combo FROM study_sessions WHERE id=$1',
      [id],
    );
    if (!result.rows.length) return undefined;
    const session = await publicSession(result.rows[0]);
    const missed = await client.query(
      'SELECT DISTINCT word_id FROM review_events WHERE session_id=$1 AND correct=FALSE AND word_id IS NOT NULL',
      [id],
    );
    session.missedIds = missed.rows.map((row) => row.word_id);
    return session;
  }, true);
}

/** Snapshot a bounded deck so refreshes and multiple tabs resume the same challenge. */
export async function startSession(options: StudyOptions, requestId: string) {
  return transaction(async (client) => {
    const settings = await learnerSettings(client, true);
    const previous = await client.query(
      "SELECT id,mode,options,items,position,correct,xp,revealed,status,combo,best_combo FROM study_sessions WHERE request_id=$1 OR status='active' ORDER BY created_at DESC LIMIT 1",
      [requestId],
    );
    if (previous.rows.length) return publicSession(previous.rows[0]);
    const day = localDay(new Date(), settings.timezone);
    const introduced = await client.query(
      'SELECT count(*)::int AS count FROM daily_word_rewards WHERE local_day=$1 AND introduced',
      [day],
    );
    const newLimit = Math.max(0, settings.newPerDay - introduced.rows[0].count);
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
    if (options.mode === 'cloze')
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
      .filter((word) => options.cram || word.progress !== 'new' || newCount++ < newLimit)
      .slice(0, options.size);
    if (!chosen.length)
      return {
        empty: true,
        reason: options.cram
          ? 'No matching words are available. Try another topic or mode.'
          : 'You’re caught up for this selection. Try free practice or come back when a review is due.',
      };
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
    const previousKinds = new Map(recent.rows.map((row) => [row.word_id, row.exercise]));
    const offset = options.mode === 'mixed' ? Math.floor(Math.random() * mixedModeCount) : 0;
    const items = chosen.map((word, index) => {
      const mode =
        options.mode === 'mixed'
          ? variedMode(word, index + offset, previousKinds.get(word.id))
          : options.mode;
      return makeStudyItem(word, { ...options, mode }, index, distractors);
    });
    const id = randomUUID();
    const created = await client.query(
      'INSERT INTO study_sessions(id,request_id,mode,options,items) VALUES($1,$2,$3,$4,$5) RETURNING id,mode,options,items,position,correct,xp,revealed,status,combo,best_combo',
      [id, requestId, options.mode, JSON.stringify(options), JSON.stringify(items)],
    );
    return publicSession(created.rows[0]);
  });
}

export async function revealSession(id: string, position: number) {
  return transaction(async (client) => {
    const result = await client.query(
      'SELECT id,mode,options,items,position,correct,xp,revealed,status,combo,best_combo FROM study_sessions WHERE id=$1 FOR UPDATE',
      [id],
    );
    const row = result.rows[0];
    if (!row) return undefined;
    if (row.status !== 'active' || row.position !== position)
      throw new ConflictError(
        'This session advanced in another window. Resume the current challenge.',
      );
    await client.query(
      'UPDATE study_sessions SET revealed=TRUE,updated_at=clock_timestamp() WHERE id=$1',
      [id],
    );
    return publicSession({ ...row, revealed: true });
  });
}

/** Grade and schedule atomically, recording each request once and bounding daily rewards. */
export async function answerSession(input: {
  id: string;
  position: number;
  requestId: string;
  answer: string;
  grade?: Grade;
}): Promise<AnswerResult | undefined> {
  return transaction(async (client) => {
    const settings = await learnerSettings(client, true);
    const found = await client.query(
      'SELECT id,mode,options,items,position,correct,xp,revealed,status,combo,best_combo FROM study_sessions WHERE id=$1 FOR UPDATE',
      [input.id],
    );
    const row = found.rows[0];
    if (!row) return undefined;
    const duplicate = await client.query(
      'SELECT session_id,result FROM review_events WHERE request_id=$1',
      [input.requestId],
    );
    if (duplicate.rows.length) {
      if (duplicate.rows[0].session_id !== input.id || !duplicate.rows[0].result)
        throw new ConflictError('This review request was already used.');
      const saved = duplicate.rows[0].result as AnswerResult;
      const item = (row.items as StudyItem[])[input.position];
      return {
        ...saved,
        pair: saved.pair || (item?.word.id === saved.wordId ? wordPair(item.word) : undefined),
        session: await publicSession(row),
      };
    }
    if (row.status !== 'active' || row.position !== input.position)
      throw new ConflictError(
        'This session advanced in another window. Resume the current challenge.',
      );
    const item = (row.items as StudyItem[])[row.position];
    if (item.kind === 'recall' && (!row.revealed || !input.grade))
      throw new ValidationError('Reveal the answer and choose how well you remembered it.');
    const judged = gradeAnswer(item, input.answer, input.grade);
    const current = await client.query(
      `SELECT ${vocabularyColumns} FROM vocabulary WHERE id=$1 FOR UPDATE`,
      [item.word.id],
    );
    const word = current.rows.length ? mapWord(current.rows[0]) : undefined;
    const scheduled =
      !!word &&
      !word.suspended &&
      !row.options.cram &&
      wordLabel(word) === wordLabel(item.word) &&
      word.english === item.word.english &&
      JSON.stringify(word.usage) === JSON.stringify(item.word.usage) &&
      (item.kind !== 'cloze' || word.example?.nl === item.word.example?.nl);
    let nextReview: string | undefined;
    if (scheduled && word) {
      const next = await scheduleFSRS(word, judged.grade);
      nextReview = next.nextReview;
      await client.query(
        'UPDATE vocabulary SET progress=$2,last_reviewed=$3,next_review=$4,interval_days=$5,review_count=$6,fsrs_card=$7,updated_at=clock_timestamp() WHERE id=$1',
        [
          word.id,
          next.progress,
          next.lastReviewed,
          next.nextReview,
          next.intervalDays,
          next.reviewCount,
          JSON.stringify(next.fsrsCard),
        ],
      );
    }
    const day = localDay(new Date(), settings.timezone);
    const xp = word
      ? await awardXP(
          client,
          day,
          normalizeAnswer(item.word.dutch.replace(/^(de|het) /i, '')),
          judged.correct,
          scheduled && word.progress === 'new',
          item.kind,
        )
      : 0;
    const position = row.position + 1;
    const status = position === row.items.length ? 'complete' : 'active';
    const updated = await client.query(
      'UPDATE study_sessions SET position=$2,correct=correct+$3,xp=xp+$4,revealed=FALSE,status=$5,combo=CASE WHEN $3=1 THEN combo+1 ELSE 0 END,best_combo=greatest(best_combo,CASE WHEN $3=1 THEN combo+1 ELSE 0 END),updated_at=clock_timestamp() WHERE id=$1 RETURNING id,mode,options,items,position,correct,xp,revealed,status,combo,best_combo',
      [input.id, position, judged.correct ? 1 : 0, xp, status],
    );
    const result: AnswerResult = {
      requestId: input.requestId,
      wordId: item.word.id,
      correct: judged.correct,
      expected: item.answer,
      pair: wordPair(item.word),
      contrast: item.contrast,
      example: contextExample(item.word),
      situation: item.word.usage?.situation,
      cue: item.word.usage?.cue,
      explanation:
        (judged.explanation ||
          (judged.correct
            ? 'A little stronger in your memory.'
            : 'A useful word to revisit soon.')) +
        (!scheduled && !row.options.cram
          ? ' This word changed in your library, so its review date was kept.'
          : ''),
      xp,
      nextReview,
      scheduled,
      session: await publicSession(updated.rows[0]),
      newAchievements: [],
    };
    await client.query(
      'INSERT INTO review_events(request_id,word_id,rating,session_id,exercise,correct,xp,local_day,scheduled,result) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
      [
        input.requestId,
        word?.id || null,
        judged.grade,
        input.id,
        item.kind,
        judged.correct,
        xp,
        day,
        scheduled,
        JSON.stringify(result),
      ],
    );
    result.newAchievements = await unlockAchievements(client);
    await client.query('UPDATE review_events SET result=$2 WHERE request_id=$1', [
      input.requestId,
      JSON.stringify(result),
    ]);
    return result;
  });
}

export async function abandonSession(id: string) {
  return transaction(async (client) => {
    await learnerSettings(client, true);
    await client.query(
      "UPDATE study_sessions SET status='abandoned',updated_at=clock_timestamp() WHERE id=$1 AND status='active'",
      [id],
    );
    return { success: true };
  });
}
