import { VocabularyWord } from '@/types/vocabulary';
/** Personal edits take priority over a supplied lesson; dictionary examples remain available. */
export function contextExample(word: VocabularyWord) {
  return word.usage?.personalExample || word.usage?.example || word.example;
}
