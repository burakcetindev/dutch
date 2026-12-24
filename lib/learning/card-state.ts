import { ValidationError } from '@/lib/errors';

/** Validate serialized scheduler state during recovery; never accept it in ordinary edits. */
export function importCardState(value: unknown): Record<string, unknown> | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'object' || Array.isArray(value))
    throw new ValidationError('Invalid scheduler state.');
  const card = value as Record<string, unknown>;
  const required = [
    'stability',
    'difficulty',
    'state',
    'reps',
    'lapses',
    'scheduledDays',
    'learningStep',
  ];
  for (const key of required) {
    if (
      typeof card[key] !== 'number' ||
      !Number.isFinite(card[key]) ||
      Number(card[key]) < 0 ||
      Number(card[key]) > 1000000
    )
      throw new ValidationError('Invalid scheduler state.');
  }
  if (Number(card.difficulty) > 10 || ![0, 1, 2, 3].includes(Number(card.state)))
    throw new ValidationError('Invalid scheduler difficulty or state.');
  if (!['new', 'learning', 'review', 'relearning'].includes(String(card.scheduleStatus)))
    throw new ValidationError('Invalid scheduler status.');
  if (typeof card.dueAt !== 'string' || !Number.isFinite(Date.parse(card.dueAt)))
    throw new ValidationError('Invalid scheduler due date.');
  if (
    card.lastReviewAt != null &&
    (typeof card.lastReviewAt !== 'string' || !Number.isFinite(Date.parse(card.lastReviewAt)))
  )
    throw new ValidationError('Invalid scheduler review date.');
  if (typeof card.cardId !== 'string' || card.cardId.length > 255)
    throw new ValidationError('Invalid scheduler card ID.');
  return Object.fromEntries(
    [...required, 'scheduleStatus', 'dueAt', 'lastReviewAt', 'cardId'].map((key) => [
      key,
      card[key],
    ]),
  );
}
