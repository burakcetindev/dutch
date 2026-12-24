'use client';
import { DailyMissions } from '@/src/components/game/DailyMissions';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus, Rocket, Sparkles, Trophy, BookMarked } from 'lucide-react';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { WordDialog } from '@/src/components/vocabulary/WordDialog';
import { DailyQuest } from '@/src/components/dashboard/DailyQuest';
import { StatCards } from '@/src/components/dashboard/StatCards';
import { TopicCards } from '@/src/components/dashboard/TopicCards';
import { ActivityPreview } from '@/src/components/dashboard/ActivityPreview';
import { achievementDefinitions } from '@/lib/learning/achievements';
export default function Home() {
  const { overview, loading, error } = useVocabulary();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">PLAY A LITTLE. LEARN A LOT.</span>
          <h1>
            Your next Dutch adventure<span className="accent">.</span>
          </h1>
          <p>Collect words. Build confidence. Find your rhythm.</p>
        </div>
        <button
          className="button secondary"
          onClick={(event) => {
            event.currentTarget.focus();
            setAdding(true);
          }}
        >
          <Plus size={17} />
          Add word
        </button>
      </div>
      {!overview ? (
        <div className="loading-panel" role="status">
          {error
            ? 'Your learning space is temporarily unavailable.'
            : 'Getting your adventure ready…'}
        </div>
      ) : !overview.collection.total ? (
        <section className="empty-panel">
          <Rocket size={48} />
          <h2>A whole new world of words.</h2>
          <p>Choose an offline vocabulary pack, or bring along your own collection.</p>
          <Link className="button primary" href="/packs">
            Discover vocabulary <ArrowRight size={17} />
          </Link>
          <Link className="text-link" href="/settings">
            Import your collection
          </Link>
        </section>
      ) : (
        <>
          <DailyQuest overview={overview} />
          <StatCards overview={overview} />
          <DailyMissions game={overview.game} />
          <TopicCards collection={overview.collection} />
          <div className="dashboard-lower">
            <ActivityPreview game={overview.game} />
            <section className="panel badge-preview">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">LITTLE WINS TO COLLECT</span>
                  <h2>Make room for proud moments</h2>
                </div>
                <Trophy size={21} />
              </div>
              <div className="mini-badges">
                {achievementDefinitions.slice(0, 3).map((badge, index) => {
                  const earned = overview.game.achievements.some((item) => item.key === badge.key);
                  return (
                    <Link
                      key={badge.key}
                      href="/progress"
                      className={`mini-badge ${earned ? 'earned' : ''}`}
                    >
                      <span>
                        {index === 0 ? (
                          <Sparkles size={27} />
                        ) : index === 1 ? (
                          <BookMarked size={27} />
                        ) : (
                          <Trophy size={27} />
                        )}
                      </span>
                      <strong>{badge.title}</strong>
                      <small>{earned ? 'Unlocked!' : 'Your next little win'}</small>
                    </Link>
                  );
                })}
              </div>
              <p className="muted">Meaningful progress, one challenge at a time.</p>
              <Link className="text-link" href="/progress">
                See your collection <ArrowRight size={16} />
              </Link>
            </section>
          </div>
        </>
      )}
      {loading && overview && (
        <span className="sr-only" role="status">
          Refreshing your progress…
        </span>
      )}
      {adding && <WordDialog onClose={() => setAdding(false)} />}
    </>
  );
}
