import { DefaultScheduler, DefaultSchedulerCard, Rating } from 'ts-fsrs';
import { VocabularyWord } from '@/types/vocabulary';
import { Grade } from '@/types/learning';

// One validated scheduler per server process. This library never loads in the browser.
const ready = DefaultScheduler({
  version: 'FSRS-6',
  desiredRetention: 0.9,
  maximumInterval: 365,
  enableShortTerm: true,
  learningSteps: ['1m', '10m'],
  relearningSteps: ['10m'],
  enableFuzz: false,
});
const grades = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
} as const;

async function cardFor(word: VocabularyWord, now: Date): Promise<DefaultSchedulerCard<'FSRS-6'>> {
  const scheduler = await ready;
  if (word.fsrsCard) {
    const stored = word.fsrsCard;
    return {
      ...stored,
      dueAt: new Date(String(stored.dueAt)),
      lastReviewAt: stored.lastReviewAt ? new Date(String(stored.lastReviewAt)) : null,
    } as DefaultSchedulerCard<'FSRS-6'>;
  }
  const card = scheduler.newCard({ now });
  // Retain an older learner's established review interval on the first FSRS review.
  if ((word.intervalDays || 0) > 0 && word.lastReviewed) {
    return {
      ...card,
      state: 2,
      scheduleStatus: 'review',
      stability: Math.max(0.1, word.intervalDays!),
      difficulty: 5,
      reps: word.reviewCount || 1,
      scheduledDays: word.intervalDays!,
      lastReviewAt: new Date(word.lastReviewed),
      dueAt: word.nextReview ? new Date(word.nextReview) : now,
    };
  }
  return card;
}

/** Apply the established FSRS model and retain its complete card state for the next review. */
export async function scheduleFSRS(word: VocabularyWord, grade: Grade, now = new Date()) {
  const scheduler = await ready;
  const result = scheduler.review({ card: await cardFor(word, now), grade: grades[grade], now });
  const card = result.card;
  return {
    fsrsCard: JSON.parse(JSON.stringify(card)) as Record<string, unknown>,
    nextReview: card.dueAt.toISOString(),
    lastReviewed: now.toISOString(),
    intervalDays: card.scheduledDays,
    reviewCount: (word.reviewCount || 0) + 1,
    progress: (grade === 'again'
      ? 'learning'
      : card.scheduledDays >= 21 && card.reps >= 3
        ? 'mastered'
        : 'learning') as VocabularyWord['progress'],
  };
}

export function intervalLabel(milliseconds: number): string {
  if (milliseconds < 3600000) return `${Math.max(1, Math.round(milliseconds / 60000))} min`;
  if (milliseconds < 86400000) return `${Math.round(milliseconds / 3600000)} hr`;
  return `${Math.round(milliseconds / 86400000)} days`;
}

export async function reviewIntervals(word: VocabularyWord, now = new Date()) {
  const scheduler = await ready;
  const card = await cardFor(word, now);
  return Object.fromEntries(
    (Object.keys(grades) as Grade[]).map((grade) => [
      grade,
      intervalLabel(
        scheduler.review({ card, grade: grades[grade], now }).card.dueAt.getTime() - now.getTime(),
      ),
    ]),
  ) as Record<Grade, string>;
}
