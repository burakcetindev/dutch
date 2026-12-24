'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookCheck } from 'lucide-react';
import type { ExerciseKind, Grade, WordHistoryEntry, WordHistoryPage } from '@/types/learning';
import { PronunciationMenu } from '@/src/features/pronunciation/PronunciationMenu';
import { useRemote } from '@/src/hooks/useRemote';
import { useVocabulary } from '@/src/components/VocabularyProvider';

const exercises: Record<ExerciseKind, string> = {
  article: 'Article',
  choice: 'Dutch choice',
  meaning: 'English choice',
  order: 'Sentence order',
  cloze: 'Fill the gap',
  listening: 'Listening',
  recall: 'Recall',
  typing: 'Writing',
};

const ratings: Record<Grade, string> = {
  again: 'Missed',
  hard: 'Hard',
  good: 'Correct',
  easy: 'Easy',
};

function confidence(word: WordHistoryEntry) {
  if (word.lastResult === 'again') return { label: 'Needs review', tone: 'rose' };
  if (word.lastResult !== 'hard' && word.strongDays >= 3)
    return { label: 'Confident', tone: 'mint' };
  return { label: 'Building', tone: 'amber' };
}

function WordHistoryCard({ word }: { word: WordHistoryEntry }) {
  const { label, tone } = confidence(word);
  return (
    <li className="word-history-card">
      <div className="word-history-heading">
        <div>
          <strong lang="nl">{word.dutch}</strong>
          <p lang="en">{word.english}</p>
        </div>
        <span className={`confidence-tag ${tone}`}>{label}</span>
      </div>
      <p className="muted">
        {word.correct}/{word.attempts} correct · {word.strongDays} recall{' '}
        {word.strongDays === 1 ? 'day' : 'days'}
      </p>
      <PronunciationMenu word={word.dutch} audio={word.audio} />
      <details>
        <summary>Recent attempts</summary>
        <ol>
          {word.recent.map((attempt, index) => (
            <li key={index}>
              <time dateTime={attempt.day}>{attempt.day}</time>
              <span>{exercises[attempt.exercise]}</span>
              <strong>{ratings[attempt.rating]}</strong>
            </li>
          ))}
        </ol>
      </details>
      <Link href={`/practice?word=${encodeURIComponent(word.id)}`} className="text-link">
        Practise <span lang="nl">{word.dutch}</span> <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </li>
  );
}

export function LearnedShelf() {
  const { revision } = useVocabulary();
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const { data, loading, error } = useRemote<WordHistoryPage>(
    `/api/learning/history?page=${page}&retry=${retry}`,
    revision,
    false,
  );
  return (
    <section className="panel learned-shelf" aria-labelledby="word-history-heading">
      <div className="section-heading">
        <div>
          <h2 id="word-history-heading">Word history</h2>
          <p>
            Confidence grows when you recall a word on at least 3 different days and your latest
            result is Good or Easy.
          </p>
        </div>
        <BookCheck size={25} aria-hidden="true" />
      </div>
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <button className="button secondary" onClick={() => setRetry(retry + 1)}>
            Retry
          </button>
        </div>
      ) : data?.words.length ? (
        <ul className="word-history-grid">
          {data.words.map((word) => (
            <WordHistoryCard key={word.id} word={word} />
          ))}
        </ul>
      ) : loading ? (
        <p role="status">Loading word history…</p>
      ) : page === 1 ? (
        <div className="learned-empty">
          <p>Your attempts will appear here after your first challenge.</p>
          <Link className="button secondary" href="/practice">
            Start a challenge
          </Link>
        </div>
      ) : (
        <p>No words on this page.</p>
      )}
      {(page > 1 || data?.hasNext) && (
        <nav className="history-pagination" aria-label="Word history pages">
          <button
            className="button secondary"
            disabled={page === 1 || loading}
            onClick={() => setPage(page - 1)}
          >
            <ArrowLeft size={16} /> Newer
          </button>
          <span aria-live="polite">Page {page}</span>
          <button
            className="button secondary"
            disabled={!data?.hasNext || loading}
            onClick={() => setPage(page + 1)}
          >
            Older <ArrowRight size={16} />
          </button>
        </nav>
      )}
    </section>
  );
}
