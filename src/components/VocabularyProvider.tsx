'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { VocabularyWord } from '@/types/vocabulary';
import { ReviewRating } from '@/lib/review';

/** Read JSON and reject HTTP failures before updating visible state. */
export async function requestJSON(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.error || `Request failed (${response.status}). Please try again.`);
  return data;
}

interface VocabularyContextValue {
  words: VocabularyWord[];
  loading: boolean;
  error: string;
  notice: string;
  pending: Set<string>;
  reload: () => Promise<void>;
  update: (id: string, updates: Partial<VocabularyWord>) => Promise<void>;
  remove: (id: string) => Promise<void>;
  review: (id: string, rating: ReviewRating, requestId: string) => Promise<void>;
  importWords: (words: VocabularyWord[]) => Promise<void>;
  notify: (message: string) => void;
}
const VocabularyContext = createContext<VocabularyContextValue | null>(null);

/** Share one loaded collection across navigation; commit mutations only after confirmation. */
export function VocabularyProvider({ children }: { children: React.ReactNode }) {
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, notify] = useState('');
  const [pending, setPending] = useState(new Set<string>());
  const locks = useRef(new Set<string>());
  const wordsRef = useRef(words);
  wordsRef.current = words;
  const generation = useRef(0);

  const reload = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    setError('');
    try {
      const data = await requestJSON('/api/vocabulary-db');
      if (current === generation.current) setWords(data.vocabulary);
    } catch (e) {
      if (current === generation.current)
        setError(e instanceof Error ? e.message : 'Unable to load vocabulary.');
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const activeGeneration = generation;
    void reload();
    return () => {
      activeGeneration.current++;
    };
  }, [reload]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(''), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const mutate = useCallback(async (key: string, work: () => Promise<void>) => {
    if (locks.current.has(key)) throw new Error('A save is already in progress.');
    locks.current.add(key);
    setPending(new Set(locks.current));
    setError('');
    // Discard any older refresh response that could overwrite this mutation.
    generation.current++;
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed.');
      throw e;
    } finally {
      locks.current.delete(key);
      setPending(new Set(locks.current));
      setLoading(false);
    }
  }, []);

  const update = useCallback(
    (id: string, updates: Partial<VocabularyWord>) =>
      mutate(id, async () => {
        const expectedUpdatedAt = wordsRef.current.find((w) => w.id === id)?.updatedAt;
        const data = await requestJSON('/api/vocabulary-db', {
          method: 'PUT',
          body: JSON.stringify({ id, updates, expectedUpdatedAt }),
        });
        setWords((current) => current.map((w) => (w.id === id ? data.word : w)));
        notify('Changes saved.');
      }),
    [mutate],
  );
  const remove = useCallback(
    (id: string) =>
      mutate(id, async () => {
        await requestJSON(`/api/vocabulary-db?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        setWords((current) => current.filter((w) => w.id !== id));
        notify('Word deleted.');
      }),
    [mutate],
  );
  const review = useCallback(
    (id: string, rating: ReviewRating, requestId: string) =>
      mutate(id, async () => {
        const data = await requestJSON('/api/review', {
          method: 'POST',
          body: JSON.stringify({ id, rating, requestId }),
        });
        setWords((current) => current.map((w) => (w.id === id ? data.word : w)));
      }),
    [mutate],
  );
  const importWords = useCallback(
    (incoming: VocabularyWord[]) =>
      mutate('import', async () => {
        const result = await requestJSON('/api/vocabulary-db', {
          method: 'POST',
          body: JSON.stringify({ words: incoming }),
        });
        await reload();
        notify(
          `${result.inserted} added · ${result.updated} enriched · ${result.skipped} already up to date.`,
        );
      }),
    [mutate, reload],
  );

  return (
    <VocabularyContext.Provider
      value={{
        words,
        loading,
        error,
        notice,
        pending,
        reload,
        update,
        remove,
        review,
        importWords,
        notify,
      }}
    >
      {children}
    </VocabularyContext.Provider>
  );
}
export function useVocabulary() {
  const value = useContext(VocabularyContext);
  if (!value) throw new Error('VocabularyProvider is required.');
  return value;
}
