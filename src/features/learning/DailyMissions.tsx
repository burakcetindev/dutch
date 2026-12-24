'use client';
import Link from 'next/link';
import { useState } from 'react';
import { BookA, Check, Gift, Sparkles, Target } from 'lucide-react';
import { GameSummary } from '@/types/learning';
import { Celebration } from '@/src/features/practice/Celebration';
export function DailyMissions({ game }: { game: GameSummary }) {
  const [opened, setOpened] = useState(false);
  const complete = game.today.words >= game.settings.dailyGoal;
  const missions = [
    {
      name: 'A five-word warm-up',
      description: 'Give five different words a little attention.',
      value: game.today.words,
      target: 5,
      icon: Target,
      href: '/practice',
    },
    {
      name: 'Three little wins',
      description: 'Recall three answers correctly today.',
      value: game.today.correct,
      target: 3,
      icon: Sparkles,
      href: '/practice',
    },
    {
      name: 'An article adventure',
      description: 'Find de or het for three nouns.',
      value: game.today.articles || 0,
      target: 3,
      icon: BookA,
      href: '/practice?mode=article',
    },
  ];
  return (
    <section className="daily-missions">
      <div className="section-heading">
        <div>
          <span className="eyebrow">YOUR NEXT LITTLE WIN</span>
          <h2>Pick a mission. Find your momentum.</h2>
        </div>
        <small>Progress saves after every answer</small>
      </div>
      <div className="mission-grid">
        {missions.map(({ name, description, value, target, icon: Icon, href }) => (
          <Link
            className={`mission-card ${value >= target ? 'complete' : ''}`}
            key={name}
            href={href}
          >
            <span className="mission-icon">
              {value >= target ? <Check size={21} /> : <Icon size={21} />}
            </span>
            <h3>{name}</h3>
            <p>{description}</p>
            <progress aria-label={name} max={target} value={Math.min(value, target)} />
            <small>
              {Math.min(value, target)} / {target} {value >= target ? '· complete' : '· let’s go'}
            </small>
          </Link>
        ))}
        <div className={`daily-stamp ${complete ? 'unlocked' : ''}`}>
          <Gift size={28} />
          <strong>{opened && complete ? 'Lekker bezig!' : 'Your daily stamp'}</strong>
          <p>
            {complete
              ? 'Today’s goal is yours. A small moment worth keeping.'
              : `${Math.max(0, game.settings.dailyGoal - game.today.words)} different words to today’s stamp.`}
          </p>
          <button
            className="button secondary small"
            onClick={() => setOpened(!opened)}
            aria-expanded={opened}
          >
            {opened ? 'Close stamp' : complete ? 'Reveal your stamp' : 'Take a peek'}
          </button>
          {opened && (
            <div className="stamp-reveal" role="status">
              {complete ? (
                <>
                  <Celebration />✦ Vandaag geleerd ✦<small>You made room for Dutch today.</small>
                </>
              ) : (
                <>
                  <span>Every attempt counts.</span>
                  <Link href="/practice">Start a little quest →</Link>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
