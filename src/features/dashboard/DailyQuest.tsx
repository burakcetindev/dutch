import Link from 'next/link';
import { ArrowRight, Flame, Sparkles, Target } from 'lucide-react';
import { LearningOverview } from '@/types/learning';
import { Mascot } from '@/src/features/learning/Mascot';
export function DailyQuest({ overview }: { overview: LearningOverview }) {
  const { collection, game } = overview;
  const remaining = Math.max(0, game.settings.dailyGoal - game.today.words);
  return (
    <div className="quest-grid">
      <section className="quest-hero">
        <div className="hero-copy">
          <span className="hero-kicker">
            <span />
            YOUR DAILY ADVENTURE
          </span>
          <h2>
            {remaining ? 'A few words.\nA little more you.' : 'Today’s quest?\nYou did that.'}
          </h2>
          <p>
            {remaining
              ? `${collection.due} reviews are ready. Turn a few quiet minutes into your next Dutch win.`
              : 'Your daily goal is complete. Keep exploring, or let your new words settle in.'}
          </p>
          <Link
            className="button hero-button"
            href={game.activeSession ? `/practice?session=${game.activeSession.id}` : '/practice'}
          >
            {game.activeSession ? 'Continue your quest' : 'Let’s play & learn'}
            <ArrowRight size={18} />
          </Link>
          <span className="hero-footnote">
            <Sparkles size={13} />
            Small challenges. Real progress. Your pace.
          </span>
        </div>
        <Mascot celebrating={!remaining} />
      </section>
      <section className="daily-goal panel">
        <div className="section-heading">
          <span className="eyebrow">TODAY’S LITTLE VICTORY</span>
          <Target size={19} />
        </div>
        <div
          className="goal-ring"
          style={
            {
              '--goal-progress': `${Math.min(100, (game.today.words / game.settings.dailyGoal) * 100)}%`,
            } as React.CSSProperties
          }
        >
          <div>
            <strong>
              {game.today.words}
              <small>/{game.settings.dailyGoal}</small>
            </strong>
            <span>words practised</span>
          </div>
        </div>
        <h3>{remaining ? `${remaining} words to your goal` : 'Daily goal complete!'}</h3>
        <p>
          {remaining
            ? 'Every attempt moves you forward.'
            : 'That consistency is worth celebrating.'}
        </p>
        <div className="goal-streak">
          <Flame size={18} />
          <strong>{game.streak}</strong> day streak<Link href="/settings">Adjust goal</Link>
        </div>
      </section>
    </div>
  );
}
