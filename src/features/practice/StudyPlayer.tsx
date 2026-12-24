'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { AnswerResult, Grade, StudySession } from '@/types/learning';
import { requestJSON, useRemote } from '@/src/hooks/useRemote';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { ComboMeter } from './ComboMeter';
import { SessionRecovery } from './SessionRecovery';
import { Challenge } from './Challenge';
import { SessionSummary } from './SessionSummary';
import { achievementDefinitions } from '@/lib/learning/achievements';
export function StudyPlayer({ id, onEnd }: { id: string; onEnd: () => void }) {
  const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const remote = useRemote<StudySession>(validId ? `/api/study?id=${id}` : null, 0, false);
  const [session, setSession] = useState<StudySession | null>(null);
  const [feedback, setFeedback] = useState<AnswerResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestId = useRef(crypto.randomUUID());
  const attempt = useRef<{ answer: string; grade?: Grade } | null>(null);
  const inFlight = useRef(false);
  const { invalidate, notify, overview } = useVocabulary();
  useEffect(() => {
    if (remote.data) setSession(remote.data);
  }, [remote.data]);
  const refresh = async () => {
    try {
      setSession(await requestJSON(`/api/study?id=${id}`));
      setFeedback(null);
      setError('');
      attempt.current = null;
      requestId.current = crypto.randomUUID();
      invalidate();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to resume.');
    }
  };
  const perform = async (work: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Unable to save. Your previous progress is safe.',
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  const answer = (value: string, grade?: Grade) =>
    void perform(async () => {
      if (!session) return;
      attempt.current ||= { answer: value, grade };
      const result: AnswerResult = await requestJSON('/api/study', {
        method: 'POST',
        body: JSON.stringify({
          action: 'answer',
          id,
          position: session.position,
          requestId: requestId.current,
          ...attempt.current,
        }),
      });
      setFeedback(result);
      invalidate();
      if (result.newAchievements.length)
        notify(
          `New badge: ${result.newAchievements.map((key) => achievementDefinitions.find((badge) => badge.key === key)?.title || key).join(', ')}!`,
        );
    });
  const next = () => {
    if (!feedback) return;
    setSession(feedback.session);
    setFeedback(null);
    setError('');
    attempt.current = null;
    requestId.current = crypto.randomUUID();
    if (feedback.session.status === 'complete') void refresh();
  };
  if (!session && (!validId || remote.error || error))
    return (
      <SessionRecovery
        message={
          !validId
            ? 'This quest link is invalid. Choose an adventure to begin again.'
            : error || remote.error
        }
        busy={busy}
        onRetry={validId ? () => void perform(refresh) : undefined}
        onChoose={onEnd}
      />
    );
  if (!session)
    return (
      <div className="loading-panel" role="status">
        {remote.error || 'Preparing your challenge…'}
      </div>
    );
  if (session.status === 'complete') return <SessionSummary session={session} onRestart={onEnd} />;
  if (session.status === 'abandoned')
    return (
      <div className="empty-panel">
        <h2>Your progress is saved.</h2>
        <button className="button primary" onClick={onEnd}>
          Choose another adventure
        </button>
      </div>
    );
  return (
    <section className="study-player">
      <div className="session-topline">
        <button
          className="text-link"
          disabled={busy}
          onClick={() =>
            void perform(async () => {
              await requestJSON('/api/study', {
                method: 'POST',
                body: JSON.stringify({ action: 'abandon', id }),
              });
              invalidate();
              onEnd();
            })
          }
        >
          <ArrowLeft size={16} />
          End session
        </button>
        <span>
          <Sparkles size={15} />
          {session.xp} XP earned
        </span>
        <strong>
          {session.position + 1} of {session.total}
        </strong>
      </div>
      <progress
        className="session-progress"
        max={session.total}
        value={session.position + (feedback ? 1 : 0)}
        aria-label="Session progress"
      />
      <ComboMeter
        combo={feedback?.session.combo ?? session.combo}
        best={feedback?.session.bestCombo ?? session.bestCombo}
      />
      <Challenge
        key={`${session.id}:${session.position}`}
        autoPlay={!!overview?.game.settings.sound}
        session={session}
        feedback={feedback}
        busy={busy}
        error={error}
        onAnswer={answer}
        onReveal={() =>
          void perform(async () => {
            setSession(
              await requestJSON('/api/study', {
                method: 'POST',
                body: JSON.stringify({ action: 'reveal', id, position: session.position }),
              }),
            );
          })
        }
        onNext={next}
        onRefresh={() => void refresh()}
      />
      {error && attempt.current && (
        <button
          className="button secondary retry-save"
          disabled={busy}
          onClick={() => answer(attempt.current!.answer, attempt.current!.grade)}
        >
          Retry saving this answer
        </button>
      )}
    </section>
  );
}
