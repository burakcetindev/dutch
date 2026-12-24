import { contextExample } from '@/lib/learning/context';
import { StudyItem, StudyOptions, ExerciseKind, Grade } from '@/types/learning';
import { VocabularyWord } from '@/types/vocabulary';
import { articleFor, lemma, normalizeAnswer, wordLabel } from './labels';

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function clozeSentence(word: VocabularyWord) {
  const example = contextExample(word);
  if (!example?.nl || example.nl.length > 600) return undefined;
  const pattern = new RegExp(`(^|[^\\p{L}])${escape(lemma(word))}(?=$|[^\\p{L}])`, 'iu');
  return pattern.test(example.nl) ? example.nl.replace(pattern, '$1_____') : undefined;
}

/** Construct exercises only when their required data actually exists. */
export function makeStudyItem(
  word: VocabularyWord,
  options: StudyOptions,
  index: number,
  alternatives: VocabularyWord[],
): StudyItem {
  let kind: ExerciseKind =
    options.mode === 'mixed'
      ? (['choice', 'typing', 'recall', 'article', 'cloze'] as const)[index % 5]
      : options.mode;
  if (kind === 'article' && !['de', 'het'].includes(articleFor(word) || '')) kind = 'typing';
  const sentence = clozeSentence(word);
  if (kind === 'cloze' && !sentence) kind = 'typing';
  const answer =
    kind === 'article'
      ? articleFor(word)!
      : ['cloze', 'listening'].includes(kind)
        ? lemma(word)
        : wordLabel(word);
  let choices: string[] | undefined;
  if (kind === 'choice') {
    const meanings = new Set([word.english, ...(word.meanings || [])].map(normalizeAnswer));
    const distractors = alternatives
      .filter(
        (other) =>
          other.id !== word.id &&
          ![other.english, ...(other.meanings || [])].some((value) =>
            meanings.has(normalizeAnswer(value)),
          ),
      )
      .sort((a, b) => {
        const score = (other: VocabularyWord) =>
          Number(other.pos === word.pos) * 2 +
          Number(other.categories.some((category) => word.categories.includes(category)));
        return score(b) - score(a) || a.id.localeCompare(b.id);
      })
      .map(wordLabel);
    choices = [...new Set([answer, ...distractors])].slice(0, 4);
    if (choices.length < 2) {
      kind = 'recall';
      choices = undefined;
    } else {
      const offset = index % choices.length;
      choices = [...choices.slice(offset), ...choices.slice(0, offset)];
    }
  }
  const meaning = word.usage?.meaning || word.english;
  const prompt =
    kind === 'article'
      ? lemma(word)
      : kind === 'listening'
        ? 'Listen, then write what you hear.'
        : kind === 'cloze'
          ? meaning
          : kind === 'recall' && options.direction === 'nl-en'
            ? wordLabel(word)
            : meaning;
  return {
    word,
    kind,
    prompt,
    answer: kind === 'recall' && options.direction === 'nl-en' ? meaning : answer,
    choices: kind === 'article' ? ['de', 'het'] : choices,
    sentence: kind === 'cloze' ? sentence : undefined,
  };
}

export function gradeAnswer(item: StudyItem, answer: string, selfGrade?: Grade) {
  if (item.kind === 'recall') return { correct: selfGrade !== 'again', grade: selfGrade! };
  const expected = normalizeAnswer(item.answer);
  const normalized = normalizeAnswer(answer);
  const dualArticle =
    articleFor(item.word) === 'de/het' && ['typing', 'choice'].includes(item.kind);
  const correct =
    normalized === expected ||
    (dualArticle &&
      ['de', 'het'].some(
        (article) => normalized === `${article} ${normalizeAnswer(lemma(item.word))}`,
      ));
  const withoutArticle = normalizeAnswer(answer) === normalizeAnswer(lemma(item.word));
  const explanation = correct
    ? 'That’s right. Keep it going!'
    : withoutArticle && articleFor(item.word) && item.kind !== 'article'
      ? `Remember the article: ${wordLabel(item.word)}.`
      : `The answer is “${item.answer}”. You’ll get another chance to practise it.`;
  return { correct, grade: (correct ? 'good' : 'again') as Grade, explanation };
}
