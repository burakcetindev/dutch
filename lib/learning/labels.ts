import { VocabularyWord } from '@/types/vocabulary';

/** Use recorded grammatical gender; never infer de/het from a noun's spelling. */
export function articleFor(word: Pick<VocabularyWord, 'article' | 'pos' | 'dutch'>) {
  return (
    word.article ||
    (word.pos?.match(/^noun\s*(?:·|,)\s*(de\/het|de|het)\b/)?.[1] as VocabularyWord['article'])
  );
}
export function lemma(word: Pick<VocabularyWord, 'dutch'>): string {
  return word.dutch.replace(/^(de|het)\s+/i, '').trim();
}
export function wordLabel(word: Pick<VocabularyWord, 'article' | 'pos' | 'dutch'>): string {
  const article = articleFor(word);
  return article && !/^(de|het)\s/i.test(word.dutch) ? `${article} ${word.dutch}` : word.dutch;
}
export function levelLabel(level: string): string {
  return level === 'unassessed' ? 'Level not assessed' : level;
}
export function frequencyLabel(rank?: number): string {
  return !rank
    ? 'Your vocabulary'
    : rank <= 1000
      ? 'Core vocabulary'
      : rank <= 4000
        ? 'Everyday vocabulary'
        : 'Build your range';
}
export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFC')
    .trim()
    .toLocaleLowerCase('nl')
    .replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ');
}
