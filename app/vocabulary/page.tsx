'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  Plus,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  X,
  Star,
  Gamepad2,
} from 'lucide-react';
import { VocabularyWord } from '@/types/vocabulary';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { LevelTrail } from '@/src/components/game/LevelTrail';
import { WordCard } from '@/src/components/vocabulary/WordCard';
import { WordDialog } from '@/src/components/vocabulary/WordDialog';
import { useRemote } from '@/src/hooks/useRemote';
import { useDebouncedValue } from '@/src/hooks/useDebouncedValue';
import { levelLabel } from '@/lib/learning/labels';
interface LibraryPage {
  vocabulary: VocabularyWord[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}
function Library() {
  const { overview, revision, confirmedWord } = useVocabulary();
  const params = useSearchParams();
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState(params.get('search') || '');
  useEffect(() => {
    // A delayed router notification can describe an older keystroke.
    // Read the current address so it cannot overwrite newer local input.
    setSearch(new URLSearchParams(window.location.search).get('search') || '');
  }, [params]);
  const query = useDebouncedValue(params.toString());
  const remote = useRemote<LibraryPage>(`/api/vocabulary-db?paged=1&${query}`, revision);
  const options = overview?.collection.options;
  const page = remote.data;
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(window.location.search);
    if (value && value !== 'all' && value !== 'false') next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    window.history.replaceState(null, '', `/vocabulary${next.size ? '?' + next : ''}`);
  };
  const active = [
    'search',
    'category',
    'level',
    'progress',
    'function',
    'starred',
    'suspended',
    'pack',
    'practical',
    'learned',
  ].some((key) => !!params.get(key) && params.get(key) !== 'all');
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR GROWING WORD COLLECTION</span>
          <h1>
            A word for every adventure<span className="accent">.</span>
          </h1>
          <p>Explore the meanings. Notice the patterns. Make them yours.</p>
        </div>
        <button
          className="button primary"
          disabled={!overview}
          onClick={(event) => {
            event.currentTarget.focus();
            setAdding(true);
          }}
        >
          <Plus size={17} />
          Add word
        </button>
      </div>
      <details className="library-chapters" open={!active}>
        <summary>Explore your A1–B2 learning trail</summary>
        {overview && <LevelTrail collection={overview.collection} />}
      </details>
      <div className="library-toolbar">
        <label className="search-box">
          <Search size={20} />
          <span className="sr-only">Search vocabulary</span>
          <input
            type="search"
            value={search}
            placeholder="A Dutch word, meaning, or example…"
            onChange={(event) => {
              setSearch(event.target.value);
              change('search', event.target.value);
            }}
          />
        </label>
        <Link
          href={`/practice?${new URLSearchParams(Object.fromEntries(['level', 'category', 'practical', 'starred'].filter((key) => params.has(key)).map((key) => [key, params.get(key)!]))).toString()}`}
          className="button secondary"
        >
          <Gamepad2 size={18} />
          Play & learn
        </Link>
      </div>
      <div className="filters">
        <span className="filter-label">
          <SlidersHorizontal size={16} />
          Filters
        </span>
        <label>
          <span className="sr-only">Category</span>
          <select
            value={params.get('category') || 'all'}
            onChange={(event) => change('category', event.target.value)}
          >
            <option value="all">All topics</option>
            {options?.categories.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Level</span>
          <select
            value={params.get('level') || 'all'}
            onChange={(event) => change('level', event.target.value)}
          >
            <option value="all">All learning labels</option>
            {options?.levels.map((value) => (
              <option key={value} value={value}>
                {levelLabel(value)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Progress</span>
          <select
            value={params.get('progress') || 'all'}
            onChange={(event) => change('progress', event.target.value)}
          >
            <option value="all">All progress</option>
            <option value="new">New</option>
            <option value="learning">Learning</option>
            <option value="mastered">Mastered</option>
          </select>
        </label>
        <button
          className={`filter-chip ${params.get('starred') === 'true' ? 'selected' : ''}`}
          aria-pressed={params.get('starred') === 'true'}
          onClick={() => change('starred', params.get('starred') === 'true' ? 'false' : 'true')}
        >
          <Star size={14} />
          Starred
        </button>
        <button
          className={`filter-chip ${params.get('suspended') === 'true' ? 'selected' : ''}`}
          aria-pressed={params.get('suspended') === 'true'}
          onClick={() => change('suspended', params.get('suspended') === 'true' ? 'false' : 'true')}
        >
          Paused
        </button>
        <button
          className={`filter-chip ${params.get('practical') === 'true' ? 'selected' : ''}`}
          aria-pressed={params.get('practical') === 'true'}
          onClick={() => change('practical', params.get('practical') === 'true' ? 'false' : 'true')}
        >
          Real-life lessons
        </button>
        <button
          className={`filter-chip ${params.get('learned') === 'true' ? 'selected' : ''}`}
          aria-pressed={params.get('learned') === 'true'}
          onClick={() => change('learned', params.get('learned') === 'true' ? 'false' : 'true')}
        >
          Recalled correctly
        </button>
        {active && (
          <button
            className="text-link"
            onClick={() => {
              setSearch('');
              window.history.replaceState(null, '', '/vocabulary');
            }}
          >
            <X size={14} />
            Clear
          </button>
        )}
      </div>
      <div className="results-heading">
        <span aria-live="polite">
          {page
            ? `${page.total.toLocaleString()} ${page.total === 1 ? 'word' : 'words'}`
            : 'Finding your words…'}
          {remote.loading && page ? ' · updating' : ''}
        </span>
        <label>
          Sort by
          <select
            value={params.get('sort') || 'recommended'}
            onChange={(event) => change('sort', event.target.value)}
          >
            <option value="recommended">Recommended lessons</option>
            <option value="alphabetical">Dutch A–Z</option>
            <option value="frequency">Most common first</option>
            <option value="recent">Recently added</option>
            <option value="level">Learning label</option>
            <option value="due">Review date</option>
          </select>
        </label>
      </div>
      {remote.error && (
        <div className="message error" role="alert">
          {remote.error}
        </div>
      )}
      {!page ? (
        <div className="loading-panel" role="status">
          Opening your word collection…
        </div>
      ) : !page.total ? (
        <div className="empty-panel">
          <h2>{active ? 'No words found.' : 'Your collection starts here.'}</h2>
          <p>
            {active
              ? 'Try another search or clear the filters.'
              : 'Discover a vocabulary pack to start exploring.'}
          </p>
          <Link className="button secondary" href="/packs">
            Discover vocabulary
          </Link>
        </div>
      ) : (
        <div className={`word-grid ${remote.loading ? 'refreshing' : ''}`}>
          {page.vocabulary.map((word) => (
            <WordCard key={word.id} word={confirmedWord(word)} />
          ))}
        </div>
      )}
      {page && page.pageCount > 1 && (
        <nav className="pagination" aria-label="Word library pages">
          <button
            className="button secondary"
            disabled={page.page <= 1 || remote.loading}
            onClick={() => {
              change('page', String(page.page - 1));
              window.scrollTo({ top: 0 });
            }}
          >
            <ArrowLeft size={16} />
            Previous
          </button>
          <span>
            Page {page.page} of {page.pageCount}
          </span>
          <button
            className="button secondary"
            disabled={page.page >= page.pageCount || remote.loading}
            onClick={() => {
              change('page', String(page.page + 1));
              window.scrollTo({ top: 0 });
            }}
          >
            Next
            <ArrowRight size={16} />
          </button>
        </nav>
      )}
      {adding && <WordDialog onClose={() => setAdding(false)} />}
    </>
  );
}
export default function VocabularyPage() {
  return (
    <Suspense fallback={<div className="loading-panel">Opening your library…</div>}>
      <Library />
    </Suspense>
  );
}
