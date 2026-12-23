'use client';
import Link from 'next/link';
export default function LearningError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="empty-panel" role="alert">
      <span className="eyebrow">LET’S TRY THAT AGAIN</span>
      <h1>This page couldn’t be opened.</h1>
      <p>Your saved vocabulary is still in the database.</p>
      <div className="error-actions">
        <button className="button primary" onClick={reset}>
          Try again
        </button>
        <Link className="button secondary" href="/">
          Back to overview
        </Link>
      </div>
    </section>
  );
}
