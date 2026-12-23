'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useReviewTime } from '@/src/components/useReviewTime';
import { ArrowRight, ArrowLeft, RotateCcw, Volume2, CheckCircle2 } from 'lucide-react';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { reviewQueue, ReviewRating, displayDutch } from '@/lib/review';
import { VocabularyWord } from '@/types/vocabulary';
import { speakDutch } from '@/src/components/vocabulary/WordCard';

function Session({
  initial,
  reverse,
  onEnd,
}: {
  initial: VocabularyWord[];
  reverse: boolean;
  onEnd: () => void;
}) {
  const { review, pending, notify } = useVocabulary();
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState('');
  const [ratings, setRatings] = useState({ again: 0, good: 0, easy: 0 });
  const requestId = useRef(crypto.randomUUID());
  const attemptedRating = useRef<ReviewRating | null>(null);
  const inFlight = useRef(false);
  const word = initial[index];
  const busy = word && pending.has(word.id);
  const rate = useCallback(
    async (rating: ReviewRating) => {
      if (!word || !revealed || inFlight.current) return;
      if (attemptedRating.current && attemptedRating.current !== rating) {
        setError('Retry the same rating to safely confirm your previous review.');
        return;
      }
      inFlight.current = true;
      attemptedRating.current = rating;
      setError('');
      try {
        await review(word.id, rating, requestId.current);
        setRatings((current) => ({ ...current, [rating]: current[rating] + 1 }));
        setIndex((current) => current + 1);
        setRevealed(false);
        requestId.current = crypto.randomUUID();
        attemptedRating.current = null;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Review could not be saved. Please retry.');
      } finally {
        inFlight.current = false;
      }
    },
    [word, revealed, review],
  );
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        !word ||
        busy ||
        (event.target as HTMLElement)?.closest('button, input, textarea, select, a, summary')
      )
        return;
      if (event.code === 'Space' && !revealed) {
        event.preventDefault();
        setRevealed(true);
      }
      if (revealed && ['1', '2', '3'].includes(event.key)) {
        event.preventDefault();
        void rate(
          ({ '1': 'again', '2': 'good', '3': 'easy' } as const)[event.key as '1' | '2' | '3'],
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [word, busy, revealed, rate]);
  if (!word)
    return (
      <div className="session-complete">
        <CheckCircle2 size={54} />
        <span className="eyebrow">ONE SMALL STEP, TAKEN</span>
        <h2>Look at you, showing up.</h2>
        <p>You reviewed {initial.length} words. Your next reviews are scheduled.</p>
        <div className="session-results">
          <span>
            <strong>{ratings.again}</strong>Again
          </span>
          <span>
            <strong>{ratings.good}</strong>Remembered
          </span>
          <span>
            <strong>{ratings.easy}</strong>Easy
          </span>
        </div>
        <p className="muted">
          Words marked “Again” return in 10 minutes. Others return after their interval.
        </p>
        <Link className="button primary" href="/">
          Back to overview <ArrowRight size={17} />
        </Link>
        <button className="text-link" onClick={onEnd}>
          Check for another session
        </button>
      </div>
    );
  return (
    <section className="practice-session">
      <div className="session-topline">
        <button className="text-link" disabled={busy} onClick={onEnd}>
          <ArrowLeft size={16} /> End session
        </button>
        <span>
          {index + 1} of {initial.length}
        </span>
      </div>
      <progress max={initial.length} value={index} aria-label="Session progress" />
      <div className="recall-card">
        <span className="eyebrow">
          {reverse ? 'HOW DO YOU SAY THIS IN DUTCH?' : 'WHAT DOES THIS MEAN?'}
        </span>
        <span className="level-badge">{word.level}</span>
        <h2 lang={reverse ? 'en' : 'nl'}>{reverse ? word.english : displayDutch(word)}</h2>
        <p className="recall-hint">Take a moment. Say the answer out loud.</p>
        {revealed ? (
          <div className="recall-answer">
            <h3 lang={reverse ? 'nl' : 'en'}>{reverse ? displayDutch(word) : word.english}</h3>
            <button
              className="text-link"
              onClick={() => {
                if (!speakDutch(displayDutch(word)))
                  notify('Speech is unavailable in this browser.');
              }}
            >
              <Volume2 size={17} /> Listen in Dutch
            </button>
            {word.example?.nl && (
              <div className="word-example">
                <p lang="nl">{word.example.nl}</p>
                <p>{word.example.en}</p>
              </div>
            )}
            {word.notes && <p className="muted">{word.notes}</p>}
          </div>
        ) : (
          <button className="button primary" onClick={() => setRevealed(true)}>
            Show answer <span className="keyboard-key">Space</span>
          </button>
        )}
      </div>
      {revealed && (
        <div className="rating-section">
          <p>How well did you remember?</p>
          <div className="rating-buttons">
            <button disabled={busy} onClick={() => void rate('again')}>
              <span>1 · Again</span>
              <small>Review in 10 minutes</small>
            </button>
            <button disabled={busy} onClick={() => void rate('good')}>
              <span>2 · Got it</span>
              <small>Build a steady interval</small>
            </button>
            <button disabled={busy} onClick={() => void rate('easy')}>
              <span>3 · Easy</span>
              <small>Leave a little more time</small>
            </button>
          </div>
        </div>
      )}
      {busy && (
        <p role="status" className="muted">
          Saving your review…
        </p>
      )}
      {error && (
        <p role="alert" className="message error">
          {error}
        </p>
      )}
    </section>
  );
}

export default function PracticePage() {
  const { words, loading, error } = useVocabulary();
  const [session, setSession] = useState<VocabularyWord[] | null>(null);
  const [reverse, setReverse] = useState(false);
  const now = useReviewTime();
  const queue = reviewQueue(words, now);
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">A MOMENT TO REMEMBER</span>
          <h1>
            Small practice. Real progress<span className="accent">.</span>
          </h1>
          <p>Recall it, check it, then give your memory a little space.</p>
        </div>
      </div>
      {session ? (
        <Session initial={session} reverse={reverse} onEnd={() => setSession(null)} />
      ) : loading ? (
        <div className="loading-panel" role="status">
          Preparing your practice…
        </div>
      ) : (
        <section className="practice-intro panel">
          <div className="practice-symbol">
            <RotateCcw size={34} />
          </div>
          <h2>
            {queue.length
              ? 'Ready for a few words?'
              : error
                ? 'Practice is unavailable.'
                : 'You’re all caught up.'}
          </h2>
          <p>
            {queue.length
              ? `A focused session of ${queue.length} words, with overdue reviews first and up to 5 new words.`
              : 'Add words to your collection, or come back when your next review is due.'}
          </p>
          {queue.length > 0 && (
            <>
              <fieldset className="direction-control">
                <legend>Practice direction</legend>
                <label>
                  <input
                    type="radio"
                    name="direction"
                    checked={!reverse}
                    onChange={() => setReverse(false)}
                  />{' '}
                  Dutch → English
                </label>
                <label>
                  <input
                    type="radio"
                    name="direction"
                    checked={reverse}
                    onChange={() => setReverse(true)}
                  />{' '}
                  English → Dutch
                </label>
              </fieldset>
              <button className="button primary" onClick={() => setSession(queue)}>
                Begin practice <ArrowRight size={17} />
              </button>
              <small>Your reviews save automatically. You can stop at any time.</small>
            </>
          )}
          <Link className="text-link" href="/vocabulary">
            Explore your word library <ArrowRight size={15} />
          </Link>
          <div className="practice-explainer">
            <span>
              <strong>01</strong>Try to recall
            </span>
            <span>
              <strong>02</strong>Reveal the meaning
            </span>
            <span>
              <strong>03</strong>Choose your next interval
            </span>
          </div>
        </section>
      )}
    </>
  );
}
