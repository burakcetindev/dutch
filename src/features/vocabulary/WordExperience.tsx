'use client';
import { VideoExamples } from '@/src/features/video/VideoExamples';
import { contextExample } from '@/lib/learning/context';
import { useState } from 'react';
import Link from 'next/link';
import { Lightbulb, RotateCcw, ArrowRight, CalendarClock } from 'lucide-react';
import { VocabularyWord } from '@/types/vocabulary';
import { PronunciationMenu } from '@/src/features/pronunciation/PronunciationMenu';
import { lemma, wordLabel } from '@/lib/learning/labels';
export function WordExperience({ word }: { word: VocabularyWord }) {
  const [now] = useState(() => Date.now());
  const [flipped, setFlipped] = useState(false);
  const example = contextExample(word);
  const stage =
    word.progress === 'mastered'
      ? 3
      : (word.reviewCount || 0) >= 3
        ? 2
        : (word.reviewCount || 0) > 0
          ? 1
          : 0;
  const stages = [
    'Ready to discover',
    'Getting familiar',
    'Growing stronger',
    'Established review',
  ];
  const renderSentence = (sentence: string) => {
    const target = lemma(word);
    const start = sentence.toLocaleLowerCase('nl').indexOf(target.toLocaleLowerCase('nl'));
    return start < 0 ? (
      sentence
    ) : (
      <>
        {sentence.slice(0, start)}
        <mark>{sentence.slice(start, start + target.length)}</mark>
        {sentence.slice(start + target.length)}
      </>
    );
  };
  return (
    <div className="word-experience">
      <PronunciationMenu
        key={`${word.id}:${flipped}`}
        word={wordLabel(word)}
        sentence={flipped ? undefined : example?.nl}
        audio={word.audio}
      />
      <VideoExamples word={word.dutch} />
      <div className="situation-caption">
        <span>{word.usage?.situation || 'IN EVERYDAY DUTCH'}</span>
        {word.usage && <small>{word.usage.level} lesson</small>}
      </div>
      {example?.nl ? (
        <>
          <div
            className={`situation-example ${flipped ? 'recall-side' : ''}`}
            key={`${word.id}-${flipped}`}
          >
            <p lang={flipped ? 'en' : 'nl'}>{flipped ? example.en : renderSentence(example.nl)}</p>
            {!flipped && (
              <p className="example-translation" lang="en">
                {example.en || 'Add an English translation in Edit word.'}
              </p>
            )}
            {flipped && <span className="recall-invitation">Can you say this in Dutch?</span>}
          </div>
          <button
            className="example-flip"
            onClick={() => setFlipped(!flipped)}
            aria-pressed={flipped}
          >
            <RotateCcw size={14} />
            {flipped ? 'Reveal Dutch' : 'Try from memory'}
          </button>
        </>
      ) : (
        <div className="situation-example">
          <p>Add a sentence from your day in Details & practice.</p>
        </div>
      )}
      {word.usage?.cue && (
        <details className="memory-cue">
          <summary>
            <Lightbulb size={14} />A little memory cue
          </summary>
          <p>{word.usage.cue}</p>
          <small>
            {word.usage.personalExample
              ? 'Your saved example'
              : 'Original Woord lesson · CC BY 4.0'}
          </small>
        </details>
      )}
      <div className="memory-stage">
        <div className="memory-stage-pips" aria-hidden="true">
          {[0, 1, 2, 3].map((n) => (
            <i key={n} className={n <= stage ? 'filled' : ''} />
          ))}
        </div>
        <span>{stages[stage]}</span>
      </div>
      {word.nextReview && (
        <small className="next-word-review">
          <CalendarClock size={12} />
          {Date.parse(word.nextReview) <= now
            ? 'Ready to revisit'
            : `Review ${new Date(word.nextReview).toLocaleDateString()}`}
        </small>
      )}
      <Link className="word-practice-link" href={`/practice?word=${encodeURIComponent(word.id)}`}>
        Practise this word <ArrowRight size={15} />
      </Link>
    </div>
  );
}
