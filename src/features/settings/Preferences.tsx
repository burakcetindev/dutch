'use client';
import { useState } from 'react';
import { Check, Target } from 'lucide-react';
import { LearnerSettings } from '@/types/learning';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { requestJSON } from '@/src/hooks/useRemote';
export function Preferences({ initial }: { initial: LearnerSettings }) {
  const { invalidate, notify } = useVocabulary();
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const zones =
    typeof Intl.supportedValuesOf === 'function'
      ? Intl.supportedValuesOf('timeZone')
      : ['UTC', 'Europe/Amsterdam'];
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await requestJSON('/api/settings', { method: 'PUT', body: JSON.stringify(settings) });
      invalidate();
      notify('Your learning preferences are saved.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to save settings.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="panel preferences-form" onSubmit={save}>
      <div className="section-heading">
        <div>
          <span className="eyebrow">MAKE ROOM FOR YOUR RHYTHM</span>
          <h2>A little challenge that fits your day.</h2>
        </div>
        <Target size={23} />
      </div>
      <div className="form-grid">
        <label>
          Daily goal
          <select
            value={settings.dailyGoal}
            onChange={(event) =>
              setSettings({ ...settings, dailyGoal: Number(event.target.value) })
            }
          >
            {[...new Set([5, 10, 15, 20, 30, 50, 100, initial.dailyGoal])]
              .sort((a, b) => a - b)
              .map((value) => (
                <option key={value} value={value}>
                  {value} different words
                </option>
              ))}
          </select>
          <small>Your goal celebrates attempts, including the tricky ones.</small>
        </label>
        <label>
          New words per day
          <select
            value={settings.newPerDay}
            onChange={(event) =>
              setSettings({ ...settings, newPerDay: Number(event.target.value) })
            }
          >
            {[...new Set([0, 5, 10, 15, 20, 30, 50, initial.newPerDay])]
              .sort((a, b) => a - b)
              .map((value) => (
                <option key={value} value={value}>
                  {value === 0 ? 'Reviews only' : `${value} new words`}
                </option>
              ))}
          </select>
          <small>Due reviews always come before introducing new words.</small>
        </label>
        <label>
          Learning timezone
          <select
            value={settings.timezone}
            onChange={(event) => setSettings({ ...settings, timezone: event.target.value })}
          >
            <option value="UTC">UTC</option>
            {[...new Set([...zones, initial.timezone, settings.timezone])]
              .sort()
              .filter((value) => value !== 'UTC')
              .map((value) => (
                <option key={value}>{value}</option>
              ))}
          </select>
          <small>Daily goals and streaks follow this local calendar.</small>
        </label>
        <div className="timezone-helper">
          <button
            type="button"
            className="button secondary small"
            onClick={() =>
              setSettings({
                ...settings,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              })
            }
          >
            Use my device’s timezone
          </button>
        </div>
      </div>
      <label className="free-practice">
        <input
          type="checkbox"
          checked={settings.sound}
          onChange={(event) => setSettings({ ...settings, sound: event.target.checked })}
        />
        <span>
          <strong>Auto-play listening challenges</strong>
          <small>
            Play the next attributed recording automatically while you’re in listening mode. Online
            recordings load from Wikimedia Commons.
          </small>
        </span>
      </label>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button className="button primary" disabled={busy}>
        {busy ? 'Saving…' : 'Save preferences'}
        <Check size={17} />
      </button>
      <p className="privacy-caption">
        No accounts, ad tracking, or external grading services. Personal notes and learning history
        stay in your local database. Reduced-motion preferences from your device are respected.
      </p>
    </form>
  );
}
