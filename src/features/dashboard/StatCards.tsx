import { BookOpen, CheckCheck, Layers3, Zap } from 'lucide-react';
import { LearningOverview } from '@/types/learning';
export function StatCards({ overview }: { overview: LearningOverview }) {
  const cards = [
    {
      label: 'Words to explore',
      value: overview.collection.total,
      caption: 'A whole world of possibilities',
      icon: BookOpen,
      color: 'violet',
    },
    {
      label: 'In your memory',
      value: overview.collection.learning,
      caption: 'Getting a little more familiar',
      icon: Layers3,
      color: 'amber',
    },
    {
      label: 'Mastered',
      value: overview.collection.mastered,
      caption: 'Still revisited for lasting recall',
      icon: CheckCheck,
      color: 'mint',
    },
    {
      label: 'Today’s XP',
      value: overview.game.today.xp,
      caption: 'Earned through your best attempts',
      icon: Zap,
      color: 'rose',
    },
  ];
  return (
    <section className="stats-grid" aria-label="Your learning progress">
      {cards.map(({ label, value, caption, icon: Icon, color }) => (
        <div className="stat-card" key={label}>
          <span className={`stat-icon ${color}`}>
            <Icon size={20} />
          </span>
          <div>
            <span className="stat-label">{label}</span>
            <strong>{value.toLocaleString()}</strong>
            <small>{caption}</small>
          </div>
        </div>
      ))}
    </section>
  );
}
