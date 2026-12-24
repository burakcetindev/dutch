import { contextExample, wordPair } from '@/lib/learning/context';
import type { ExerciseKind, Grade, StudyItem, StudyOptions, WordPair } from '@/types/learning';
import type { VocabularyWord } from '@/types/vocabulary';
import { articleFor, lemma, normalizeAnswer, wordLabel } from './labels';

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function clozeSentence(word: VocabularyWord) {
  const example = contextExample(word);
  if (!example?.nl || example.nl.length > 600) return undefined;
  const pattern = new RegExp(`(^|[^\\p{L}])${escape(lemma(word))}(?=$|[^\\p{L}])`, 'iu');
  return pattern.test(example.nl) ? example.nl.replace(pattern, '$1_____') : undefined;
}

export function sentenceForOrdering(word: VocabularyWord) {
  const example = contextExample(word);
  if (!example?.nl || !example.en || example.nl.length > 180) return undefined;
  const tokens = example.nl.trim().split(/\s+/);
  return tokens.length >= 4 && tokens.length <= 10 && new Set(tokens).size >= 3
    ? { ...example, tokens }
    : undefined;
}

function rotate<T>(items: T[], offset: number) {
  const position = offset % items.length;
  return [...items.slice(position), ...items.slice(0, position)];
}

function sentenceTiles(tokens: string[], seed: number) {
  const tiles = [...tokens];
  // Seed the shuffle so a stored deck keeps its tile order on refresh.
  let state = (seed + 1) >>> 0;
  for (let index = tiles.length - 1; index > 0; index--) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const swap = state % (index + 1);
    [tiles[index], tiles[swap]] = [tiles[swap], tiles[index]];
  }
  return tiles.join(' ') === tokens.join(' ') ? rotate(tiles, 1) : tiles;
}

const gloss = (word: VocabularyWord) => word.usage?.meaning || word.english;
function glosses(word: VocabularyWord) {
  return [gloss(word), word.english, ...(word.meanings || [])]
    .flatMap((meaning) => [meaning, ...meaning.split(/[,;/]/)])
    .map(normalizeAnswer);
}

function choiceOptions(
  word: VocabularyWord,
  alternatives: VocabularyWord[],
  label: (entry: VocabularyWord) => string,
  seed: number,
) {
  const selected: VocabularyWord[] = [];
  const meanings = new Set(glosses(word));
  const labels = new Set([normalizeAnswer(label(word))]);
  const relevance = (other: VocabularyWord) =>
    Number(other.pos === word.pos) * 2 +
    Number(other.categories.some((category) => word.categories.includes(category)));
  // Rotate within equally relevant candidates so similar questions get different decoys.
  for (const score of [3, 2, 1, 0]) {
    const group = alternatives
      .filter((entry) => entry.id !== word.id && relevance(entry) === score)
      .sort((a, b) => a.id.localeCompare(b.id));
    for (const candidate of rotate(group, seed)) {
      const printed = normalizeAnswer(label(candidate));
      const candidateGlosses = glosses(candidate);
      if (labels.has(printed) || candidateGlosses.some((value) => meanings.has(value))) continue;
      selected.push(candidate);
      labels.add(printed);
      candidateGlosses.forEach((value) => meanings.add(value));
      if (selected.length === 3) return selected;
    }
  }
  return selected;
}

/** Construct exercises only when their required data actually exists. */
export function makeStudyItem(
  word: VocabularyWord,
  options: StudyOptions,
  index: number,
  alternatives: VocabularyWord[],
): StudyItem {
  let kind: ExerciseKind = options.mode === 'mixed' ? availableMixedModes(word)[0] : options.mode;
  const sentence = clozeSentence(word);
  const ordering = kind === 'order' ? sentenceForOrdering(word) : undefined;
  if (kind === 'article' && !['de', 'het'].includes(articleFor(word) || '')) kind = 'typing';
  if ((kind === 'cloze' && !sentence) || (kind === 'order' && !ordering)) kind = 'typing';

  let choices: string[] | undefined;
  let contrast: WordPair[] | undefined;
  if (kind === 'choice' || kind === 'meaning') {
    const label = kind === 'meaning' ? gloss : wordLabel;
    const distractors = choiceOptions(word, alternatives, label, index);
    if (!distractors.length) {
      kind = 'recall';
    } else {
      contrast = distractors.map(wordPair);
      choices = rotate([label(word), ...distractors.map(label)], index);
    }
  }

  const meaning = gloss(word);
  const englishAnswer = kind === 'meaning' || (kind === 'recall' && options.direction === 'nl-en');
  const prompt =
    kind === 'article'
      ? lemma(word)
      : kind === 'listening'
        ? 'Listen, then write what you hear.'
        : kind === 'order'
          ? ordering!.en
          : englishAnswer
            ? wordLabel(word)
            : meaning;
  const answer =
    kind === 'article'
      ? articleFor(word)!
      : kind === 'cloze' || kind === 'listening'
        ? lemma(word)
        : kind === 'order'
          ? ordering!.tokens.join(' ')
          : englishAnswer
            ? meaning
            : wordLabel(word);

  return {
    word,
    kind,
    prompt,
    answer,
    choices: kind === 'article' ? ['de', 'het'] : choices,
    contrast,
    sentence: kind === 'cloze' ? sentence : undefined,
    tiles: kind === 'order' ? sentenceTiles(ordering!.tokens, index) : undefined,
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
  const missedArticle =
    item.kind === 'typing' &&
    articleFor(item.word) &&
    normalized === normalizeAnswer(lemma(item.word));
  const explanation = correct
    ? 'That’s right. Keep it going!'
    : missedArticle
      ? `Remember the article: ${wordLabel(item.word)}.`
      : `The answer is “${item.answer}”. You’ll get another chance to practise it.`;
  return { correct, grade: (correct ? 'good' : 'again') as Grade, explanation };
}

const mixedModes = [
  'choice',
  'order',
  'meaning',
  'cloze',
  'recall',
  'typing',
  'article',
  'listening',
] as const;

function availableMixedModes(word: VocabularyWord) {
  return mixedModes.filter((mode) => {
    if (mode === 'order') return Boolean(sentenceForOrdering(word));
    if (mode === 'cloze') return Boolean(clozeSentence(word));
    if (mode === 'article') return ['de', 'het'].includes(articleFor(word) || '');
    // Mixed sessions work offline even when the network is unavailable.
    if (mode === 'listening') return Boolean(word.audio?.url.startsWith('/audio/'));
    return true;
  });
}

export function mixExercises(
  words: VocabularyWord[],
  options: StudyOptions,
  alternatives: VocabularyWord[],
  previous: Map<string, string>,
  seed: number,
) {
  const counts = new Map<ExerciseKind, number>();
  let last: ExerciseKind | undefined;
  return words.map((word, index) => {
    const candidates = rotate(availableMixedModes(word), seed + index).map((mode) =>
      makeStudyItem(word, { ...options, mode }, seed + index, alternatives),
    );
    const penalty = (kind: ExerciseKind) =>
      Number(kind === last) * 100 +
      Number(kind === previous.get(word.id)) * 40 +
      (counts.get(kind) || 0);
    const item = candidates.sort((a, b) => penalty(a.kind) - penalty(b.kind))[0];
    last = item.kind;
    counts.set(item.kind, (counts.get(item.kind) || 0) + 1);
    return item;
  });
}
