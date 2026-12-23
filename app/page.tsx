'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useReviewTime } from '@/src/components/useReviewTime';
import {
  ArrowRight,
  ArrowUpRight,
  Plus,
  Upload,
  Download,
  ShieldCheck,
  BookOpen,
  Layers,
  Check,
  RefreshCw,
} from 'lucide-react';
import { useVocabulary, requestJSON } from '@/src/components/VocabularyProvider';
import { WordDialog } from '@/src/components/vocabulary/WordDialog';
import { calculateStats } from '@/lib/stats';
import { reviewQueue } from '@/lib/review';

export default function Home() {
  const { words, loading, error, pending, importWords, notify, reload } = useVocabulary();
  const [dialog, setDialog] = useState(false);
  const [busy, setBusy] = useState('');
  const [actionError, setActionError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const stats = useMemo(() => calculateStats(words), [words]);
  const now = useReviewTime();
  const queue = reviewQueue(words, now);
  const due = words.filter(
    (w) => w.progress !== 'new' && (!w.nextReview || Date.parse(w.nextReview) <= now),
  ).length;
  const preferredTopics = [
    'Daily life',
    'Food & drink',
    'Travel',
    'Home',
    'Health',
    'Work & study',
  ];
  const categories = Object.entries(stats.byCategory)
    .sort((a, b) => {
      const priority = (name: string) => {
        const rank = preferredTopics.indexOf(name);
        return rank === -1 ? 99 : rank;
      };
      return priority(a[0]) - priority(b[0]) || b[1] - a[1];
    })
    .slice(0, 6);
  const masteredPercent = stats.total ? Math.round((stats.mastered / stats.total) * 100) : 0;
  const action = async (key: string, work: () => Promise<void>) => {
    setBusy(key);
    setActionError('');
    try {
      await work();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Action failed.');
    } finally {
      setBusy('');
    }
  };
  const seed = () =>
    action('starter', async () => {
      const response = await fetch('/data/starter.json');
      if (!response.ok) throw new Error('Starter vocabulary could not be loaded.');
      const { parseJSON } = await import('@/lib/import-export');
      await importWords(parseJSON(await response.text()));
    });
  const exportWords = (format: 'json' | 'csv') =>
    action('export', async () => {
      const utilities = await import('@/lib/vocabulary');
      if (format === 'json') utilities.exportVocabularyToJSON(words);
      else utilities.exportVocabularyToCSV(words);
      notify('Export downloaded. JSON is recommended for recovery.');
    });
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">A LITTLE, EVERY DAY</span>
          <h1>
            Make Dutch part of your day<span className="accent">.</span>
          </h1>
          <p>A few words today. A little more confidence tomorrow.</p>
        </div>
        <button
          className="button secondary"
          onClick={() => setDialog(true)}
          disabled={loading || !!busy}
        >
          <Plus size={17} /> Add word
        </button>
      </div>
      {loading && !words.length ? (
        <div className="loading-panel" role="status">
          Opening your learning space…
        </div>
      ) : (
        <>
          <section className="hero-panel">
            <div className="hero-copy">
              <span className="hero-kicker">
                <span /> YOUR NEXT SMALL STEP
              </span>
              <h2>
                {queue.length
                  ? 'A fresh moment\nfor your Dutch.'
                  : words.length
                    ? 'A little pause.\nYou’ve earned it.'
                    : 'Your first words\nstart here.'}
              </h2>
              <p>
                {queue.length
                  ? `${due} words ready for review. Your session includes up to 5 new words and takes just a few minutes.`
                  : words.length
                    ? 'You’re all caught up for now. Browse your collection or add something you heard today.'
                    : 'Build a useful everyday vocabulary with our starter collection, or bring your own words.'}
              </p>
              {queue.length ? (
                <Link className="button hero-button" href="/practice">
                  Start a short practice <ArrowRight size={18} />
                </Link>
              ) : words.length ? (
                <Link className="button hero-button" href="/vocabulary">
                  Explore your words <ArrowRight size={18} />
                </Link>
              ) : (
                <button className="button hero-button" disabled={!!busy || !!error} onClick={seed}>
                  {busy === 'starter' ? 'Adding words…' : 'Add starter vocabulary'}
                  <ArrowRight size={18} />
                </button>
              )}
              <span className="hero-footnote">
                {queue.length
                  ? `${queue.length} words in this session · Your progress saves automatically`
                  : 'Small steps count. Keep going at your own pace.'}
              </span>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="art-orbit orbit-one" />
              <div className="art-orbit orbit-two" />
              <div className="art-dot" />
              <div className="sample-word">
                <span>WOORD VAN DE DAG</span>
                <strong>gezellig</strong>
                <em>/ɣəˈzɛləx/</em>
                <p>cosy · pleasant · sociable</p>
                <div>
                  Een gezellige avond.<small>A lovely evening.</small>
                </div>
                <span className="sample-badge">A very Dutch kind of feeling.</span>
              </div>
              <div className="art-spark">✳</div>
            </div>
          </section>
          <section className="stats-grid" aria-label="Your learning progress">
            {[
              {
                label: 'Words collected',
                value: stats.total,
                icon: BookOpen,
                hint: 'Your growing vocabulary',
              },
              {
                label: 'In progress',
                value: stats.learning,
                icon: Layers,
                hint: 'Getting a little more familiar',
              },
              {
                label: 'Mastered',
                value: stats.mastered,
                icon: Check,
                hint: `${masteredPercent}% of your collection`,
              },
            ].map(({ label, value, icon: Icon, hint }) => (
              <div className="stat-card" key={label}>
                <div>
                  <span>{label}</span>
                  <Icon size={18} />
                </div>
                <strong>{value.toLocaleString()}</strong>
                <small>{hint}</small>
              </div>
            ))}
          </section>
          <div className="dashboard-grid">
            <section className="panel">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">EXPLORE BY TOPIC</span>
                  <h2>Words for your world</h2>
                </div>
                <Link className="text-link" href="/vocabulary">
                  View all <ArrowUpRight size={16} />
                </Link>
              </div>
              {categories.length ? (
                <div className="topic-grid">
                  {categories.map(([category, count], i) => (
                    <Link
                      className="topic"
                      key={category}
                      href={`/vocabulary?category=${encodeURIComponent(category)}`}
                    >
                      <span className={`topic-mark topic-${i % 3}`}>
                        {category.slice(0, 1).toUpperCase()}
                      </span>
                      <div>
                        <strong>{category}</strong>
                        <small>{count} words</small>
                      </div>
                      <ArrowUpRight size={16} />
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="muted">Add your first words to see topics here.</p>
              )}
            </section>
            <section className="panel collection-panel">
              <span className="eyebrow">YOUR COLLECTION</span>
              <h2>A home for every word.</h2>
              <p>Bring your vocabulary along, keep a copy, or discover useful everyday words.</p>
              <div className="collection-actions">
                <button
                  onClick={() => fileInput.current?.click()}
                  disabled={!!busy || pending.size > 0}
                >
                  <Upload size={17} />
                  <span>
                    Import vocabulary<small>CSV, JSON, or Excel (.xlsx)</small>
                  </span>
                  <ArrowUpRight size={16} />
                </button>
                <button onClick={seed} disabled={!!busy || loading || pending.size > 0}>
                  <Plus size={17} />
                  <span>
                    {busy === 'starter' ? 'Adding starter words…' : 'Add starter vocabulary'}
                    <small>Context, articles & examples included</small>
                  </span>
                  <ArrowUpRight size={16} />
                </button>
                <details>
                  <summary>
                    <Download size={17} /> Export your collection
                  </summary>
                  <div className="export-actions">
                    <button disabled={!words.length || !!busy} onClick={() => exportWords('json')}>
                      Download JSON
                    </button>
                    <button disabled={!words.length || !!busy} onClick={() => exportWords('csv')}>
                      Download CSV
                    </button>
                  </div>
                </details>
                <button
                  disabled={!!busy || loading || pending.size > 0}
                  onClick={() =>
                    action('backup', async () => {
                      const data = await requestJSON('/api/save-state', {
                        method: 'POST',
                        body: '{}',
                      });
                      notify(data.message);
                    })
                  }
                >
                  <ShieldCheck size={17} />
                  <span>
                    {busy === 'backup' ? 'Creating backup…' : 'Create recovery backup'}
                    <small>Earlier snapshots are kept</small>
                  </span>
                  <ArrowUpRight size={16} />
                </button>
              </div>
            </section>
          </div>
          <section className="learning-note">
            <span>✳</span>
            <div>
              <strong>A word is easier to remember in a sentence.</strong>
              <p>Say the examples out loud. Connect them to a moment in your own day.</p>
            </div>
            <Link href="/practice" className="text-link">
              Give it a try <ArrowRight size={16} />
            </Link>
          </section>
          <div className="subtle-row">
            <span>Changes save to your database as you go.</span>
            <button
              className="text-link"
              disabled={loading || pending.size > 0 || !!busy}
              onClick={() => void reload()}
            >
              <RefreshCw size={14} /> Refresh collection
            </button>
          </div>
        </>
      )}
      {actionError && (
        <p role="alert" className="message error">
          {actionError}
        </p>
      )}
      <input
        ref={fileInput}
        type="file"
        accept=".csv,.json,.xlsx"
        className="sr-only"
        aria-label="Import vocabulary file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file)
            void action('import', async () => {
              const { parseFileToVocabulary } = await import('@/lib/vocabulary');
              await importWords(await parseFileToVocabulary(file));
            });
        }}
      />
      {busy === 'import' && <p role="status">Validating and importing your words…</p>}
      {dialog && <WordDialog onClose={() => setDialog(false)} />}
    </>
  );
}
