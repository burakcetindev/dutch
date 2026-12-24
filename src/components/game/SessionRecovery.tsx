import { ArrowLeft, RefreshCw } from 'lucide-react';
/** A broken or expired quest link must not strand the learner on a loading screen. */
export function SessionRecovery({
  message,
  busy,
  onRetry,
  onChoose,
}: {
  message: string;
  busy: boolean;
  onRetry?: () => void;
  onChoose: () => void;
}) {
  return (
    <section className="empty-panel" role="alert">
      <h2>Let’s get your adventure back.</h2>
      <p>{message}</p>
      <p>Your words and completed learning progress are still saved.</p>
      <div className="summary-actions">
        <button className="button primary" onClick={onChoose}>
          <ArrowLeft size={17} />
          Choose another adventure
        </button>
        {onRetry && (
          <button className="button secondary" disabled={busy} onClick={onRetry}>
            <RefreshCw size={17} />
            {busy ? 'Opening your quest…' : 'Try opening it again'}
          </button>
        )}
      </div>
    </section>
  );
}
