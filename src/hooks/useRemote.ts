'use client';
import { useEffect, useState } from 'react';

const cache = new Map<string, unknown>();
export async function requestJSON(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    cache: 'no-store',
  });
  const data = await response.json().catch(() => undefined);
  if (!response.ok)
    throw new Error(data?.error || `The request failed (${response.status}). Please try again.`);
  if (!data || typeof data !== 'object')
    throw new Error('The app returned an unexpected response. Please try again.');
  return data;
}

/** Abort obsolete requests, reuse recent pages, and keep a confirmed page visible while refreshing. */
export function useRemote<T>(url: string | null, revision = 0, cacheable = true) {
  const key = `${revision}:${url}`;
  const [state, setState] = useState<{
    key: string;
    url: string | null;
    data?: T;
    loading: boolean;
    error: string;
  }>({
    key,
    url,
    data: cacheable ? (cache.get(key) as T | undefined) : undefined,
    loading: !!url,
    error: '',
  });
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const cached = cacheable ? (cache.get(key) as T | undefined) : undefined;
    setState((current) => ({
      key,
      url,
      data: cached || (current.url === url ? current.data : undefined),
      loading: true,
      error: '',
    }));
    requestJSON(url, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (cacheable) cache.set(key, data);
        if (cache.size > 12) cache.delete(cache.keys().next().value!);
        setState({ key, url, data, loading: false, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState((current) => ({
          ...current,
          loading: false,
          error: error instanceof Error ? error.message : 'Unable to load this page.',
        }));
      });
    return () => controller.abort();
  }, [url, revision, key, cacheable]);
  return {
    data:
      state.url === url ? state.data : cacheable ? (cache.get(key) as T | undefined) : undefined,
    loading: state.key !== key || state.loading,
    error: state.key === key ? state.error : '',
  };
}
