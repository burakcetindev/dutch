'use client';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { Preferences } from '@/src/components/settings/Preferences';
import { DataTools } from '@/src/components/settings/DataTools';
export default function SettingsPage() {
  const { overview } = useVocabulary();
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR PACE. YOUR SPACE.</span>
          <h1>
            Make it feel like you<span className="accent">.</span>
          </h1>
          <p>A few thoughtful preferences. A safe home for your progress.</p>
        </div>
      </div>
      <div className="settings-stack">
        {overview ? (
          <Preferences
            key={JSON.stringify(overview.game.settings)}
            initial={overview.game.settings}
          />
        ) : (
          <div className="loading-panel">Loading your preferences…</div>
        )}
        <DataTools />
      </div>
    </>
  );
}
