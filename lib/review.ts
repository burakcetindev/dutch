import { wordLabel } from './learning/labels';
import { VocabularyWord } from '@/types/vocabulary';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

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
  return wordLabel(word);
}
