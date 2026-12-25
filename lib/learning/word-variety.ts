import { lemma } from '@/lib/learning/labels';
import type { StudyItem, StudyWordMix } from '@/types/learning';
import type { VocabularyWord } from '@/types/vocabulary';

function wordGroup(word: VocabularyWord) {
  const pos = word.pos?.trim().toLowerCase() || '';
  if (/\b(?:phrase|expression|idiom|spreekwoord|uitdrukking)\b/u.test(pos)) return 'Phrases';
  if (/^(?:noun|zelfstandig naamwoord|znw)\b/u.test(pos) || word.article) return 'Nouns';
  if (/^(?:verb|werkwoord|ww)\b/u.test(pos)) return 'Verbs';
  if (/^(?:adjective|bijvoeglijk naamwoord|bnw)\b/u.test(pos)) return 'Adjectives';
  if (lemma(word).includes(' ')) return 'Phrases';
  return 'Other words';
}

function topicFor(word: VocabularyWord) {
  return word.categories
    ?.find((topic) => topic.trim())
    ?.trim()
    .toLowerCase();
}

function count<Key>(counts: Map<Key, number>, key: Key) {
  counts.set(key, (counts.get(key) || 0) + 1);
}

/** Within a recency band, spread practice across word types and topics.
 * Keep the original ranking when two candidates offer the same variety. */
export function chooseVariedWords(
  pool: VocabularyWord[],
  size: number,
  recency: ReadonlyMap<string, number>,
  reviews: VocabularyWord[],
) {
  const groups = new Map<string, number>();
  const topics = new Map<string | undefined, number>();
  const chosen: VocabularyWord[] = [];
  const remaining = pool.map((word) => ({
    word,
    group: wordGroup(word),
    topic: topicFor(word),
    recent: recency.get(word.id) || 0,
  }));
  function record(group: string, topic: string | undefined) {
    count(groups, group);
    count(topics, topic);
  }
  for (const word of reviews) record(wordGroup(word), topicFor(word));

  while (remaining.length && chosen.length < size) {
    const score = (entry: (typeof remaining)[number]) =>
      entry.recent * 1000 + (groups.get(entry.group) || 0) * 2 + (topics.get(entry.topic) || 0);
    const best = remaining.reduce(
      (index, entry, current) => (score(entry) < score(remaining[index]) ? current : index),
      0,
    );
    const [entry] = remaining.splice(best, 1);
    chosen.push(entry.word);
    record(entry.group, entry.topic);
  }
  return chosen;
}

export function summarizeWordMix(items: StudyItem[]): StudyWordMix {
  const words = new Map(items.map((item) => [item.word.id, item]));
  const groups = new Map<string, number>();
  const topics = new Set<string>();
  let recent = 0;
  let recentDue = 0;
  let tracked = true;
  for (const { word, selection } of words.values()) {
    count(groups, wordGroup(word));
    const topic = topicFor(word);
    if (topic) topics.add(topic);
    if (!selection) tracked = false;
    if (selection?.recent) {
      recent++;
      if (selection.review) recentDue++;
    }
  }
  return {
    distinct: words.size,
    groups: [...groups.entries()].map(([label, total]) => ({ label, total })),
    topics: topics.size,
    ...(tracked ? { recent, recentDue } : {}),
  };
}
