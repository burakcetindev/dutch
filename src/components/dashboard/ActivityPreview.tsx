import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { GameSummary } from '@/types/learning';
export function ActivityPreview({ game }: { game: GameSummary }) {
  const maximum = Math.max(game.settings.dailyGoal, ...game.week.map((day) => day.words));
  return (
    <section className="panel activity-preview">
      <div className="section-heading">
        <div>
          <span className="eyebrow">A LITTLE MOMENTUM</span>
          <h2>Your week in words</h2>
        </div>
        <Link className="text-link" href="/progress">
          Your progress <ArrowRight size={16} />
        </Link>
      </div>
      <div
        className="week-chart"
        role="img"
        aria-label={`Words practised in the last seven days: ${game.week.map((day) => `${day.day}: ${day.words}`).join(', ')}`}
      >
        {game.week.map((day, index) => (
          <div key={day.day} className={index === 6 ? 'today' : ''}>
            <span>{day.words || ''}</span>
            <div className="bar-track">
              <div
                style={{ height: `${Math.max(day.words ? 7 : 3, (day.words / maximum) * 100)}%` }}
              />
            </div>
            <small>
              {new Date(`${day.day}T12:00:00Z`).toLocaleDateString('en', { weekday: 'short' })}
            </small>
          </div>
        ))}
      </div>
      <p className="activity-caption">
        {game.today.words
          ? 'Look at that. You’re building a habit.'
          : 'Your next small step starts a new trail.'}
      </p>
    </section>
  );
}
