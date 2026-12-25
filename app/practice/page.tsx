'use client';
import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Play, RotateCcw, Sparkles } from 'lucide-react';
import { studyModes, StudyMode, StudySession } from '@/types/learning';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { requestJSON } from '@/src/hooks/useRemote';
import { ModePicker, modeDefinitions } from '@/src/features/practice/ModePicker';
import { StudyPlayer } from '@/src/features/practice/StudyPlayer';
import { levelLabel } from '@/lib/learning/labels';
function Practice() {
  const params = useSearchParams();
  const router = useRouter();
  const { overview, invalidate } = useVocabulary();
  const [mode, setMode] = useState<StudyMode>(
    studyModes.some((option) => option === params.get('mode'))
      ? (params.get('mode') as StudyMode)
      : 'mixed',
  );
  const [size, setSize] = useState(10);
  const [direction, setDirection] = useState<'nl-en' | 'en-nl'>('nl-en');
  const [category, setCategory] = useState(params.get('category') || 'all');
  const [level, setLevel] = useState(params.get('level') || 'all');
  const [cram, setCram] = useState(!!params.get('mistakes') || !!params.get('word'));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [emptyReason, setEmptyReason] = useState('');
  const [startId, setStartId] = useState(() => crypto.randomUUID());
  const sessionId = params.get('session');
  const active = overview?.game.activeSession;
  const history = overview?.practiceHistory;
  const newWordsRemaining = overview?.game.newWordsRemaining;
  const start = async (freePractice = cram, selectedMode = mode) => {
    if (busy) return;
    setBusy(true);
    setError('');
    setEmptyReason('');
    try {
      const result = await requestJSON('/api/study', {
        method: 'POST',
        body: JSON.stringify({
          action: 'start',
          requestId: startId,
          options: {
            mode: selectedMode,
            size,
            direction,
            category,
            level,
            cram: freePractice,
            ids: (params.get('mistakes') || params.get('word'))?.split(','),
            practical: params.get('practical') === 'true',
            starred: params.get('starred') === 'true',
          },
        }),
      });
      if (result.empty) {
        setEmptyReason(result.reason);
        setStartId(crypto.randomUUID());
        return;
      }
      const session = result as StudySession;
      invalidate();
      router.replace(`/practice?session=${session.id}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to start.');
    } finally {
      setBusy(false);
    }
  };
  const finish = () => {
    invalidate();
    setStartId(crypto.randomUUID());
    router.replace('/practice');
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">A LITTLE CHALLENGE. A LITTLE CONFIDENCE.</span>
          <h1>
            Let’s make these words stick<span className="accent">.</span>
          </h1>
          <p>Choose your adventure. No lives to lose, no rush to finish.</p>
        </div>
      </div>
      {sessionId ? (
        <StudyPlayer key={sessionId} id={sessionId} onEnd={finish} />
      ) : !overview ? (
        <div className="loading-panel" role="status">
          Preparing your learning space…
        </div>
      ) : (
        <>
          {active && (
            <section className="resume-panel">
              <span className="resume-icon">
                <Play size={23} />
              </span>
              <div>
                <h2>Your adventure is waiting.</h2>
                <p>
                  {active.position} of {active.total} challenges saved. Pick up where you left off.
                </p>
              </div>
              <Link className="button primary" href={`/practice?session=${active.id}`}>
                Continue quest
                <ArrowRight size={17} />
              </Link>
              <button
                className="text-link"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await requestJSON('/api/study', {
                      method: 'POST',
                      body: JSON.stringify({ action: 'abandon', id: active.id }),
                    });
                    invalidate();
                  } catch (failure) {
                    setError(failure instanceof Error ? failure.message : 'Unable to end session.');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                End saved session
              </button>
            </section>
          )}
          <fieldset
            className="practice-setup"
            disabled={!!active || busy}
            onChange={() => setEmptyReason('')}
          >
            <legend className="sr-only">Choose your practice</legend>
            {history && history.sessions > 0 && (
              <section className="panel session-options" aria-label="Recent vocabulary">
                <h2>Recent vocabulary</h2>
                <p>
                  {history.distinct} distinct {history.distinct === 1 ? 'word' : 'words'} in{' '}
                  {history.answers} {history.answers === 1 ? 'answer' : 'answers'} across{' '}
                  {history.sessions} {history.sessions === 1 ? 'session' : 'sessions'}.
                </p>
                <p>
                  {history.repeats} seen in either of the preceding two sessions
                  {history.dueRepeats !== undefined &&
                    ` · ${history.dueRepeats} were due for review`}
                  .
                </p>
                <p>
                  {history.groups.map(({ label, total }) => `${label} ${total}`).join(' · ')}
                  {history.topics > 0 &&
                    ` · ${history.topics} ${history.topics === 1 ? 'topic' : 'topics'}`}
                </p>
              </section>
            )}
            <div className="section-heading">
              <div>
                <span className="eyebrow">01 / PICK YOUR PLAY STYLE</span>
                <h2>A fresh way to remember</h2>
              </div>
              <span className="soft-tag">
                <Sparkles size={14} />
                {modeDefinitions.length - 1} ways to learn + a mixed quest
              </span>
            </div>
            <ModePicker
              value={mode}
              onChange={(value) => {
                setMode(value);
                setEmptyReason('');
              }}
            />
            <section className="panel session-options">
              <div>
                <span className="eyebrow">02 / MAKE IT YOURS</span>
                <h2>A small session, your way.</h2>
                <p>
                  Due reviews come first. Any new words draw from a mix of word types and topics,
                  within your daily limit.
                </p>
              </div>
              <div className="session-controls">
                <label>
                  Session length
                  <select value={size} onChange={(event) => setSize(Number(event.target.value))}>
                    <option value={5}>5 words · a little moment</option>
                    <option value={10}>10 words · a steady step</option>
                    <option value={20}>20 words · feeling focused</option>
                  </select>
                </label>
                <label>
                  Topic
                  <select value={category} onChange={(event) => setCategory(event.target.value)}>
                    <option value="all">All topics</option>
                    {overview.collection.options.categories.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Learning label
                  <select value={level} onChange={(event) => setLevel(event.target.value)}>
                    <option value="all">All labels</option>
                    {overview.collection.options.levels.map((value) => (
                      <option key={value} value={value}>
                        {levelLabel(value)}
                      </option>
                    ))}
                  </select>
                </label>
                {mode === 'recall' && (
                  <label>
                    Direction
                    <select
                      value={direction}
                      onChange={(event) => setDirection(event.target.value as 'nl-en' | 'en-nl')}
                    >
                      <option value="nl-en">Dutch → English</option>
                      <option value="en-nl">English → Dutch</option>
                    </select>
                  </label>
                )}
              </div>
              <label className="free-practice">
                <input
                  type="checkbox"
                  checked={cram}
                  onChange={(event) => setCram(event.target.checked)}
                />
                <span>
                  <strong>Free practice</strong>
                  <small>
                    Gives less recently practised words a turn and keeps review dates unchanged.
                  </small>
                </span>
                <RotateCcw size={19} />
              </label>
              {mode === 'listening' && (
                <p className="privacy-caption">
                  Listening uses existing attributed Wikimedia Commons recordings. Online audio
                  loads only when you choose Play; your notes and learning history stay local.
                </p>
              )}
              <div className="start-session-row">
                <span>
                  {overview.collection.due} reviews due in your library
                  {newWordsRemaining !== undefined &&
                    ` · ${newWordsRemaining} new words left today`}
                </span>
                <button
                  type="button"
                  className="button primary large"
                  onClick={() => void start()}
                  disabled={busy || !overview.collection.total}
                >
                  {busy ? 'Preparing your quest…' : 'Begin adventure'}
                  <ArrowRight size={18} />
                </button>
              </div>
            </section>
            {!cram && !params.get('word') && !params.get('mistakes') && (
              <button
                type="button"
                className="button secondary"
                onClick={() => {
                  setCram(true);
                  setMode('mixed');
                  void start(true, 'mixed');
                }}
                disabled={!overview.collection.total}
              >
                Explore fresh words
              </button>
            )}
          </fieldset>
          {emptyReason && (
            <section className="empty-panel" role="status">
              <h2>
                {cram
                  ? 'No matching words for this selection.'
                  : 'You’re caught up for this selection.'}
              </h2>
              <p>{emptyReason}</p>
              {!cram && (
                <button
                  className="button primary"
                  onClick={() => {
                    setCram(true);
                    setEmptyReason('');
                  }}
                >
                  Switch to free practice
                </button>
              )}
            </section>
          )}
          {error && (
            <div className="message error" role="alert">
              {error}
            </div>
          )}
          <div className="practice-note">
            <Sparkles size={18} />
            <p>
              XP celebrates today’s best effort for each word. Repeating is always welcome—your
              memory still benefits.
            </p>
          </div>
        </>
      )}
    </>
  );
}
export default function PracticePage() {
  return (
    <Suspense fallback={<div className="loading-panel">Opening your adventure…</div>}>
      <Practice />
    </Suspense>
  );
}
