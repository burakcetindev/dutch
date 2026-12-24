'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { VocabularyWord } from '@/types/vocabulary';
import { LearningOverview } from '@/types/learning';
import { requestJSON, useRemote } from '@/src/hooks/useRemote';
export { requestJSON } from '@/src/hooks/useRemote';

interface LearningContext {
  overview?: LearningOverview;
  confirmedWord: (word: VocabularyWord) => VocabularyWord;
  loading: boolean;
  error: string;
  notice: string;
  revision: number;
  pending: Set<string>;
  reload: () => void;
  invalidate: (resetWords?: boolean) => void;
  notify: (message: string) => void;
  update: (
    id: string,
    updates: Partial<VocabularyWord>,
    expectedUpdatedAt?: string,
  ) => Promise<void>;
  remove: (id: string) => Promise<void>;
  importWords: (words: VocabularyWord[]) => Promise<void>;
}
const Context = createContext<LearningContext | null>(null);

/** Load a small dashboard summary; individual screens fetch bounded pages or a single session. */
export function VocabularyProvider({ children }: { children: React.ReactNode }) {
  const [revision, setRevision] = useState(0);
  const [confirmed, setConfirmed] = useState(new Map<string, VocabularyWord>());
  const confirmedWord = (word: VocabularyWord) => {
    const saved = confirmed.get(word.id);
    return saved && Date.parse(saved.updatedAt || '') > Date.parse(word.updatedAt || '')
      ? saved
      : word;
  };
  const [notice, notify] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(new Set<string>());
  const locks = useRef(new Set<string>());
  const remote = useRemote<LearningOverview>('/api/learning', revision);
  const invalidate = useCallback((resetWords = false) => {
    if (resetWords) setConfirmed(new Map());
    setRevision((value) => value + 1);
  }, []);
  const reload = useCallback(() => {
    setError('');
    invalidate();
  }, [invalidate]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(''), 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === 'visible' && !locks.current.size) invalidate();
    };
    const timer = setInterval(refreshVisible, 60000);
    window.addEventListener('focus', refreshVisible);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refreshVisible);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [invalidate]);
  const mutate = useCallback(
    async (key: string, work: () => Promise<void>) => {
      if (locks.current.has(key)) throw new Error('A save is already in progress.');
      locks.current.add(key);
      setPending(new Set(locks.current));
      setError('');
      try {
        await work();
        invalidate();
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : 'Unable to save.');
        throw failure;
      } finally {
        locks.current.delete(key);
        setPending(new Set(locks.current));
      }
    },
    [invalidate],
  );
  const update = useCallback(
    (id: string, updates: Partial<VocabularyWord>, expectedUpdatedAt?: string) =>
      mutate(id, async () => {
        const { word } = await requestJSON('/api/vocabulary-db', {
          method: 'PUT',
          body: JSON.stringify({ id, updates, expectedUpdatedAt }),
        });
        // Render the server-confirmed record before unlocking the next edit.
        // Waiting for a background page fetch leaves a stale optimistic-lock version.
        setConfirmed((current) => {
          const next = new Map(current);
          next.delete(id);
          next.set(id, word);
          if (next.size > 48) next.delete(next.keys().next().value!);
          return next;
        });
        notify('Changes saved.');
      }),
    [mutate],
  );
  const remove = useCallback(
    (id: string) =>
      mutate(id, async () => {
        await requestJSON(`/api/vocabulary-db?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        notify('Word removed. Your learning activity is kept.');
      }),
    [mutate],
  );
  const importWords = useCallback(
    (words: VocabularyWord[]) =>
      mutate('import', async () => {
        const result = await requestJSON('/api/vocabulary-db', {
          method: 'POST',
          body: JSON.stringify({ words }),
        });
        notify(
          `${result.inserted} added · ${result.updated} enriched · ${result.skipped} already up to date.`,
        );
      }),
    [mutate],
  );
  return (
    <Context.Provider
      value={{
        overview: remote.data?.collection && remote.data.game ? remote.data : undefined,
        confirmedWord,
        loading: remote.loading,
        error: error || remote.error,
        notice,
        pending,
        revision,
        reload,
        invalidate,
        update,
        remove,
        importWords,
        notify,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useVocabulary() {
  const value = useContext(Context);
  if (!value) throw new Error('VocabularyProvider is required.');
  return value;
}
