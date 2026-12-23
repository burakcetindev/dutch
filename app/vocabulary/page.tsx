'use client';
import { Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search, Plus, ArrowLeft, ArrowRight, SlidersHorizontal, X } from 'lucide-react';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { WordCard } from '@/src/components/vocabulary/WordCard';
import { WordDialog } from '@/src/components/vocabulary/WordDialog';
import { filterVocabulary, getFilterOptions } from '@/lib/stats';
const PAGE_SIZE = 24;

function Library() {
  const { words, loading, error } = useVocabulary();
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const deferredSearch = useDeferredValue(search);
  useEffect(() => {
    setSearch(params.get('search') || '');
  }, [params]);
  const [dialog, setDialog] = useState(false);
  const options = useMemo(() => getFilterOptions(words), [words]);
  const filters = useMemo(
    () => ({
      category: params.get('category') || 'all',
      level: params.get('level') || 'all',
      progress: params.get('progress') || 'all',
      function: params.get('function') || 'all',
      search: deferredSearch,
    }),
    [params, deferredSearch],
  );
  const sort = params.get('sort') || 'alphabetical';
  const filtered = useMemo(() => {
    const result = filterVocabulary(words, filters);
    return result.sort((a, b) =>
      sort === 'recent'
        ? (b.createdAt || '').localeCompare(a.createdAt || '')
        : sort === 'level'
          ? a.level.localeCompare(b.level) || a.dutch.localeCompare(b.dutch, 'nl')
          : a.dutch.localeCompare(b.dutch, 'nl'),
    );
  }, [words, filters, sort]);
  const requestedPage = Number(params.get('page'));
  const validPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const page = Math.min(Math.ceil(filtered.length / PAGE_SIZE) || 1, validPage);
  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(window.location.search);
    if (value && value !== 'all') next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    // Query-only filters use native history: no server navigation or lost keystrokes.
    window.history.replaceState(null, '', `/vocabulary${next.size ? `?${next}` : ''}`);
  };
  const active =
    filters.search ||
    Object.entries(filters).some(([key, value]) => key !== 'search' && value !== 'all');
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR GROWING COLLECTION</span>
          <h1>
            Every word opens a door<span className="accent">.</span>
          </h1>
          <p>Explore, revisit, and make these words your own.</p>
        </div>
        <button className="button primary" onClick={() => setDialog(true)}>
          <Plus size={17} /> Add word
        </button>
      </div>
      <div className="library-toolbar">
        <label className="search-box">
          <Search size={19} />
          <span className="sr-only">Search vocabulary</span>
          <input
            type="search"
            value={search}
            placeholder="Find a Dutch word, meaning, or example…"
            onChange={(event) => {
              setSearch(event.target.value);
              change('search', event.target.value);
            }}
          />
        </label>
        <Link href="/practice" className="button secondary">
          Practice <ArrowRight size={17} />
        </Link>
      </div>
      <div className="filters">
        <span className="filter-label">
          <SlidersHorizontal size={16} /> Filter
        </span>
        <label>
          <span className="sr-only">Category</span>
          <select
            value={filters.category}
            onChange={(event) => change('category', event.target.value)}
          >
            <option value="all">All topics</option>
            {options.categories.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Level</span>
          <select value={filters.level} onChange={(event) => change('level', event.target.value)}>
            <option value="all">All levels</option>
            {options.levels.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Progress</span>
          <select
            value={filters.progress}
            onChange={(event) => change('progress', event.target.value)}
          >
            <option value="all">All progress</option>
            <option value="new">New</option>
            <option value="learning">Learning</option>
            <option value="mastered">Mastered</option>
          </select>
        </label>
        {options.functions.length > 0 && (
          <label>
            <span className="sr-only">Function</span>
            <select
              value={filters.function}
              onChange={(event) => change('function', event.target.value)}
            >
              <option value="all">All functions</option>
              {options.functions.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        )}
        {active && (
          <button
            className="text-link"
            onClick={() => {
              setSearch('');
              window.history.replaceState(null, '', '/vocabulary');
            }}
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>
      <div className="results-heading">
        <span aria-live="polite">
          {filtered.length.toLocaleString()} {filtered.length === 1 ? 'word' : 'words'}
          {active ? ` of ${words.length.toLocaleString()}` : ' in your collection'}
        </span>
        <label>
          Sort by{' '}
          <select value={sort} onChange={(event) => change('sort', event.target.value)}>
            <option value="alphabetical">Dutch A–Z</option>
            <option value="recent">Recently added</option>
            <option value="level">Learning level</option>
          </select>
        </label>
      </div>
      {loading && !words.length ? (
        <div className="loading-panel" role="status">
          Loading your words…
        </div>
      ) : !filtered.length ? (
        <div className="empty-panel">
          <h2>
            {error
              ? 'Your collection is unavailable.'
              : active
                ? 'No words found.'
                : 'A fresh page, full of possibilities.'}
          </h2>
          <p>
            {active
              ? 'Try another search or clear the filters.'
              : 'Add starter vocabulary or import your collection from the overview.'}
          </p>
          <Link className="button secondary" href="/">
            Back to overview
          </Link>
        </div>
      ) : (
        <div className="word-grid">
          {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((word) => (
            <WordCard key={word.id} word={word} />
          ))}
        </div>
      )}
      {pageCount > 1 && (
        <nav className="pagination" aria-label="Word library pages">
          <button
            className="button secondary"
            disabled={page <= 1}
            onClick={() => {
              change('page', String(page - 1));
              window.scrollTo({ top: 0 });
            }}
          >
            <ArrowLeft size={16} /> Previous
          </button>
          <span>
            Page {page} of {pageCount}
          </span>
          <button
            className="button secondary"
            disabled={page >= pageCount}
            onClick={() => {
              change('page', String(page + 1));
              window.scrollTo({ top: 0 });
            }}
          >
            Next <ArrowRight size={16} />
          </button>
        </nav>
      )}
      {dialog && <WordDialog onClose={() => setDialog(false)} />}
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
