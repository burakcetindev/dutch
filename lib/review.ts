import { VocabularyWord } from '@/types/vocabulary';

export type ReviewRating = 'again' | 'good' | 'easy';

/** Use a predictable interval schedule; a lapse always returns a word to learning. */
export function scheduleReview(
  word: Pick<VocabularyWord, 'intervalDays' | 'reviewCount'>,
  rating: ReviewRating,
  now = new Date(),
) {
  const previous = word.intervalDays || 0;
  const intervalDays =
    rating === 'again'
      ? 0
      : rating === 'easy'
        ? Math.max(4, previous * 3)
        : Math.max(1, previous * 2);
  return {
    intervalDays: Math.min(intervalDays, 365),
    reviewCount: (word.reviewCount || 0) + 1,
    lastReviewed: now.toISOString(),
    nextReview: new Date(
      now.getTime() + (rating === 'again' ? 10 * 60000 : Math.min(intervalDays, 365) * 86400000),
    ).toISOString(),
    progress: (intervalDays >= 7 ? 'mastered' : 'learning') as VocabularyWord['progress'],
  };
}

/** Prioritize overdue reviews before introducing a bounded number of new words. */
export function reviewQueue(words: VocabularyWord[], now = Date.now(), limit = 20) {
  const due = words
    .filter((w) => w.progress !== 'new' && (!w.nextReview || Date.parse(w.nextReview) <= now))
    .sort((a, b) => (Date.parse(a.nextReview || '') || 0) - (Date.parse(b.nextReview || '') || 0));
  const fresh = words
    .filter((w) => w.progress === 'new')
    .sort((a, b) => a.level.localeCompare(b.level) || a.dutch.localeCompare(b.dutch, 'nl'));
  return [...due, ...fresh.slice(0, 5)].slice(0, limit);
}

/** Include an explicitly annotated noun article without guessing from its spelling. */
export function displayDutch(word: Pick<VocabularyWord, 'dutch' | 'pos'>): string {
  const article = word.pos?.match(/^noun\s*(?:·|,)\s*(de|het)\b/)?.[1];
  return article && !/^(de|het) /i.test(word.dutch) ? `${article} ${word.dutch}` : word.dutch;
}
