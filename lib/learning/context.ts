import type { WordPair } from '@/types/learning';
import { lemma, wordLabel } from './labels';
import { VocabularyWord } from '@/types/vocabulary';
/** Personal edits take priority over a supplied lesson; dictionary examples remain available. */
export function contextExample(word: VocabularyWord) {
  return word.usage?.personalExample || word.usage?.example || word.example;
}

/** Match existing glosses and attested forms without inventing alignments. */
export function wordPair(word: VocabularyWord): WordPair {
  const english = word.usage?.meaning || word.english;
  return {
    dutch: wordLabel(word),
    audio: word.audio,
    english,
    dutchTerms: [
      wordLabel(word),
      lemma(word),
      word.forms?.plural,
      word.forms?.pastParticiple,
    ].filter((term): term is string => !!term),
    englishTerms: [...new Set([english, ...english.split(/[,;]/)])].map((term) => term.trim()),
  };
}
