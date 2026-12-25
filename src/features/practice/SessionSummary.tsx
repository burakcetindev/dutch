import Link from 'next/link';
import { ArrowRight, Check, RotateCcw, Target, Zap } from 'lucide-react';
import { StudySession } from '@/types/learning';
import { Celebration } from './Celebration';
import { Mascot } from '@/src/features/learning/Mascot';
export function SessionSummary({
  session,
  onRestart,
}: {
  session: StudySession;
  onRestart: () => void;
}) {
  const accuracy = session.total ? Math.round((session.correct / session.total) * 100) : 0;
  const mix = session.wordMix;
  return (
    <section className="session-complete panel">
      <Celebration burst />
      <div className="summary-mascot">
        <Mascot celebrating />
      </div>
      <span className="eyebrow">A LITTLE WIN, WELL EARNED</span>
      <h2>{accuracy === 100 ? 'A clean sweep. Lekker bezig!' : 'Look at you, showing up.'}</h2>
      <p>{session.total} challenges completed. Every attempt helps these words stick.</p>
      <div className="session-results">
        <div>
          <span className="stat-icon violet">
            <Zap size={21} />
          </span>
          <strong>+{session.xp}</strong>
          <small>XP earned</small>
        </div>
        <div>
          <span className="stat-icon mint">
            <Target size={21} />
          </span>
          <strong>{accuracy}%</strong>
          <small>First-attempt accuracy</small>
        </div>
        <div>
          <span className="stat-icon sky">
            <Check size={21} />
          </span>
          <strong>
            {session.correct}/{session.total}
          </strong>
          <small>Remembered</small>
        </div>
      </div>
      {mix && (
        <div className="summary-note">
          <h3>Vocabulary mix</h3>
          <p>
            {mix.distinct} distinct {mix.distinct === 1 ? 'word' : 'words'}
            {mix.topics > 0 && ` across ${mix.topics} ${mix.topics === 1 ? 'topic' : 'topics'}`}
          </p>
          <p>{mix.groups.map(({ label, total }) => `${label} ${total}`).join(' · ')}</p>
          {mix.recent !== undefined && (
            <p>
              {mix.recent} seen in the last two sessions
              {Boolean(mix.recentDue) && ` · ${mix.recentDue} were due for review`}
            </p>
          )}
        </div>
      )}
      <p className="combo-summary">
        Best run: {session.bestCombo} answers in a row. Your effort is saved.
      </p>
      <p className="summary-note">
        {session.options.cram
          ? 'Free practice leaves your review schedule unchanged.'
          : 'Your next reviews are scheduled with FSRS. They’ll return when it’s time.'}
      </p>
      <div className="summary-actions">
        <button className="button primary" onClick={onRestart}>
          <RotateCcw size={17} />
          Choose another adventure
        </button>
        <Link className="button secondary" href="/">
          Back to adventure
          <ArrowRight size={17} />
        </Link>
      </div>
      {session.missedIds.length > 0 && (
        <Link
          className="text-link"
          href={`/practice?mistakes=${encodeURIComponent(session.missedIds.join(','))}`}
        >
          Give your {session.missedIds.length} tricky words another try
          <ArrowRight size={15} />
        </Link>
      )}
    </section>
  );
}
