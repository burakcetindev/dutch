import Link from 'next/link';
import {
  ArrowUpRight,
  Coffee,
  House,
  TrainFront,
  HeartPulse,
  BriefcaseBusiness,
  MessageCircle,
  Leaf,
  BookOpen,
} from 'lucide-react';
import { CollectionSummary } from '@/types/learning';
const themes = [
  { name: 'Food & drink', icon: Coffee, color: 'amber' },
  { name: 'Home', icon: House, color: 'violet' },
  { name: 'Travel', icon: TrainFront, color: 'sky' },
  { name: 'Health', icon: HeartPulse, color: 'rose' },
  { name: 'Work & study', icon: BriefcaseBusiness, color: 'mint' },
  { name: 'Conversation', icon: MessageCircle, color: 'violet' },
  { name: 'Nature', icon: Leaf, color: 'mint' },
  { name: 'Daily life', icon: BookOpen, color: 'sky' },
];
export function TopicCards({ collection }: { collection: CollectionSummary }) {
  const topics = themes.filter((topic) => collection.byCategory[topic.name]).slice(0, 6);
  return (
    <section className="panel topic-panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">WORDS FOR YOUR WORLD</span>
          <h2>Pick your next little adventure</h2>
        </div>
        <Link className="text-link" href="/vocabulary">
          All words <ArrowUpRight size={16} />
        </Link>
      </div>
      {topics.length ? (
        <div className="topic-grid">
          {topics.map(({ name, icon: Icon, color }) => (
            <Link
              className="topic-card"
              key={name}
              href={`/practice?category=${encodeURIComponent(name)}`}
            >
              <span className={`topic-icon ${color}`}>
                <Icon size={24} />
              </span>
              <strong>{name}</strong>
              <small>{collection.byCategory[name]} words to discover</small>
              <span className="topic-play">
                Explore <ArrowUpRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="muted">Install a vocabulary pack to start exploring topics.</p>
      )}
    </section>
  );
}
