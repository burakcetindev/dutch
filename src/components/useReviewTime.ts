'use client';
import { useEffect, useState } from 'react';

/** Refresh due counts as time passes, including after returning to an idle tab. */
export function useReviewTime() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const interval = setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return now;
}
