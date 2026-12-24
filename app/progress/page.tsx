'use client';
import {
  Award,
  BookOpen,
  Crown,
  Headphones,
  Pencil,
  Shapes,
  CalendarDays,
  CheckCheck,
  Flame,
  Gem,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { LevelTrail } from '@/src/features/progress/LevelTrail';
import { LearnedShelf } from '@/src/features/progress/LearnedShelf';
import { XPBar } from '@/src/features/learning/XPBar';
import { ActivityPreview } from '@/src/features/dashboard/ActivityPreview';
import { achievementDefinitions } from '@/lib/learning/achievements';
const icons = {
  sparkles: Sparkles,
  compass: Award,
  flame: Flame,
  gem: Gem,
  calendar: CalendarDays,
  crown: Crown,
  trophy: Trophy,
  book: BookOpen,
  shapes: Shapes,
  pen: Pencil,
  headphones: Headphones,
};
export default function ProgressPage() {
  const { overview } = useVocabulary();
  if (!overview)
    return (
      <div className="loading-panel" role="status">
        Collecting your little wins…
      </div>
    );
  const { game } = overview;
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">LOOK HOW FAR YOU’VE COME</span>
          <h1>
            Small wins add up<span className="accent">.</span>
          </h1>
          <p>Your effort has a home here. Keep showing up, at your own pace.</p>
        </div>
      </div>
      <section className="progress-hero panel">
        <div className="progress-level">
          <span className="big-level">
            <Zap size={28} />
            {game.level}
          </span>
          <div>
            <span className="eyebrow">YOUR WORD ADVENTURE</span>
            <h2>Level {game.level} explorer</h2>
            <XPBar game={game} />
          </div>
        </div>
        <div className="progress-facts">
          <div>
            <Flame size={25} />
            <strong>{game.streak}</strong>
            <span>Current streak</span>
          </div>
          <div>
            <Trophy size={25} />
            <strong>{game.bestStreak}</strong>
            <span>Best streak</span>
          </div>
          <div>
            <Target size={25} />
            <strong>{game.reviews ? `${game.accuracy}%` : '—'}</strong>
            <span>Answer accuracy</span>
          </div>
        </div>
      </section>
      <LevelTrail collection={overview.collection} />
      <LearnedShelf />
      <div className="progress-grid">
        <ActivityPreview game={game} />
        <section className="panel progress-totals">
          <span className="eyebrow">EFFORT YOU CAN SEE</span>
          <h2>A growing vocabulary, a growing you.</h2>
          <div>
            <span>
              <CheckCheck size={19} />
              Different words recalled correctly
            </span>
            <strong>{game.learned}</strong>
          </div>
          <div>
            <span>
              <Sparkles size={19} />
              Learning challenges completed
            </span>
            <strong>{game.reviews}</strong>
          </div>
          <div>
            <span>
              <Zap size={19} />
              Total learning XP
            </span>
            <strong>{game.xp.toLocaleString()}</strong>
          </div>
          <p className="muted">
            A learning level celebrates consistency. It isn’t a fluency or CEFR certificate.
          </p>
        </section>
      </div>
      <section className="achievement-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR LITTLE TROPHY SHELF</span>
            <h2>Moments worth collecting</h2>
          </div>
          <span className="soft-tag">
            {game.achievements.length} / {achievementDefinitions.length} unlocked
          </span>
        </div>
        <div className="achievement-grid">
          {achievementDefinitions.map((badge) => {
            const earned = game.achievements.find((item) => item.key === badge.key);
            const Icon = icons[badge.icon];
            return (
              <div className={`achievement-card ${earned ? 'earned' : ''}`} key={badge.key}>
                <span className="achievement-icon">
                  <Icon size={34} />
                </span>
                <div>
                  <h3>{badge.title}</h3>
                  <p>{badge.description}</p>
                  <small>
                    {earned
                      ? `Unlocked ${new Date(earned.earnedAt).toLocaleDateString()}`
                      : 'Locked'}
                  </small>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
