import { VideoExamples } from '@/src/features/video/VideoExamples';
import { PronunciationMenu } from '@/src/features/pronunciation/PronunciationMenu';
import { ArrowRightLeft, BookOpen } from 'lucide-react';
import type { WordPair } from '@/types/learning';
import type { VocabularyWord } from '@/types/vocabulary';

function highlight(sentence: string, terms: string[] = []) {
  const pattern = [...new Set(terms)]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  if (!pattern) return sentence;
  // The captured phrase is the only delimiter returned by split.
  return sentence
    .split(new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(${pattern})(?![\\p{L}\\p{M}\\p{N}])`, 'iu'))
    .map((part, index) => (index % 2 ? <mark key={index}>{part}</mark> : part));
}

export function TranslationReveal({
  pair,
  example,
  situation,
  cue,
  contrast,
  answerLanguage,
}: {
  pair?: WordPair;
  example?: VocabularyWord['example'];
  situation?: string;
  cue?: string;
  contrast?: WordPair[];
  answerLanguage?: 'nl' | 'en';
}) {
  if (!pair && !example) return null;
  return (
    <div className="translation-reveal">
      {pair && (
        <dl className="translation-pair" aria-label="Vocabulary translation">
          <div lang="nl">
            <dt lang="en">Dutch</dt>
            <dd>
              {answerLanguage === 'nl' ? (
                <h3>
                  <mark>{pair.dutch}</mark>
                </h3>
              ) : (
                <mark>{pair.dutch}</mark>
              )}
            </dd>
          </div>
          <ArrowRightLeft size={18} aria-hidden="true" />
          <div lang="en">
            <dt>English</dt>
            <dd>
              {answerLanguage === 'en' ? (
                <h3>
                  <mark>{pair.english}</mark>
                </h3>
              ) : (
                <mark>{pair.english}</mark>
              )}
            </dd>
          </div>
        </dl>
      )}
      {example?.nl && (
        <div className="feedback-situation translation-example">
          <span className="eyebrow">
            <BookOpen size={16} aria-hidden="true" />
            {situation || 'In a sentence'}
          </span>
          <p lang="nl">{highlight(example.nl, pair?.dutchTerms)}</p>
          {example.en && <p lang="en">{highlight(example.en, pair?.englishTerms)}</p>}
          {cue && <small>{cue}</small>}
        </div>
      )}
      <PronunciationMenu word={pair?.dutch} sentence={example?.nl} audio={pair?.audio} />
      {pair && <VideoExamples word={pair.dutch} />}
      {!!contrast?.length && (
        <details className="contrast-list">
          <summary>Compare the other choices</summary>
          <dl>
            {contrast.map((entry) => (
              <div key={entry.dutch}>
                <dt lang="nl">
                  <mark>{entry.dutch}</mark>
                </dt>
                <dd lang="en">
                  <mark>{entry.english}</mark>
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}
