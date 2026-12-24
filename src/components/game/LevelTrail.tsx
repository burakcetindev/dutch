import Link from 'next/link';
import { ArrowRight, Compass, Flag, Mountain, Rocket } from 'lucide-react';
import { CollectionSummary } from '@/types/learning';
const chapters = [
  ['A1', 'Find your feet', 'Greetings, cafés and getting around', Compass],
  ['A2', 'Make yourself at home', 'Appointments, shopping and plans', Flag],
  ['B1', 'Handle everyday life', 'Work, housing and explaining choices', Mountain],
  ['B2', 'Say what you really mean', 'Nuance, proposals and different opinions', Rocket],
] as const;
export function LevelTrail({ collection }: { collection: CollectionSummary }) {
  return (
    <section className="level-trail panel">
      <div className="section-heading">
        <div>
          <span className="eyebrow">YOUR DUTCH PASSPORT</span>
          <h2>Small chapters. A bigger world.</h2>
          <p>Practical A1–B2 lessons. Explore any chapter at your own pace.</p>
        </div>
        <Link className="text-link" href="/progress">
          Your journey <ArrowRight size={15} />
        </Link>
      </div>
      <div className="chapter-grid">
        {chapters.map(([level, title, description, Icon]) => {
          const progress = collection.trail?.find((row) => row.level === level);
          const total = progress?.total || 0;
          const reviewed = progress?.reviewed || 0;
          return (
            <article className={`chapter-card chapter-${level.toLowerCase()}`} key={level}>
              <span className="chapter-marker">
                <Icon size={24} />
                <strong>{level}</strong>
              </span>
              <h3>{title}</h3>
              <p>{description}</p>
              <progress
                max={total || 1}
                value={reviewed}
                aria-label={`${level} lesson practice progress`}
              />
              <small>
                {reviewed} / {total} practised · {progress?.mastered || 0} mastered
              </small>
              <div>
                <Link
                  href={`/vocabulary?practical=true&level=${level}`}
                  aria-label={`Explore ${level} words`}
                >
                  Explore words
                </Link>
                <Link
                  href={`/practice?practical=true&level=${level}`}
                  aria-label={`Play ${level} lesson`}
                >
                  <ArrowRight size={17} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
      <small className="lesson-disclaimer">
        Levels are editorial learning guides, not certified CEFR assessments.
      </small>
    </section>
  );
}
