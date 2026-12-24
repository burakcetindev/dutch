'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Boxes, Check, Download, ShieldCheck, Sparkles } from 'lucide-react';
import { requestJSON, useRemote } from '@/src/hooks/useRemote';
import { useVocabulary } from '@/src/components/VocabularyProvider';
interface Pack {
  id: string;
  title: string;
  subtitle: string;
  count: number;
  withExamples: number;
  withArticles: number;
  license: string;
  color: string;
  installed: boolean;
}
export default function PacksPage() {
  const { revision, invalidate, notify } = useVocabulary();
  const remote = useRemote<{ packs: Pack[] }>('/api/packs', revision);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const install = async (id: string) => {
    setBusy(id);
    setError('');
    try {
      const result = await requestJSON('/api/packs', {
        method: 'POST',
        body: JSON.stringify({ id }),
      });
      invalidate();
      notify(
        `${result.inserted} new words · ${result.updated} existing entries enriched. Your progress is kept.`,
      );
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to add this pack.');
    } finally {
      setBusy('');
    }
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">A BIGGER WORLD OF WORDS</span>
          <h1>
            Find your next obsession<span className="accent">.</span>
          </h1>
          <p>Real dictionary content. Useful labels. A lot of little possibilities.</p>
        </div>
      </div>
      <section className="discovery-banner">
        <span>
          <Boxes size={35} />
        </span>
        <div>
          <h2>Thousands of words. Yours to explore.</h2>
          <p>
            Packs install from this app’s offline files. Your personal notes and progress stay in
            your local database.
          </p>
        </div>
        <span className="soft-tag">
          <ShieldCheck size={16} />
          Your progress is preserved
        </span>
      </section>
      {error && (
        <p className="message error" role="alert">
          {error}
        </p>
      )}
      {remote.error && (
        <p className="message error" role="alert">
          {remote.error}
        </p>
      )}
      <div className="pack-grid">
        {remote.data?.packs.map((pack) => (
          <section className={`pack-card ${pack.color}`} key={pack.id}>
            <div className="pack-art">
              <Boxes size={58} />
              <span className="pack-orb" />
              <span className="pack-star">✦</span>
            </div>
            <div className="pack-body">
              <span className="eyebrow">
                {pack.id === 'starter' ? 'A FRIENDLY FOUNDATION' : 'EXPAND YOUR EVERYDAY DUTCH'}
              </span>
              <h2>{pack.title}</h2>
              <p>{pack.subtitle}</p>
              <div className="pack-stats">
                <span>
                  <strong>{pack.count.toLocaleString()}</strong>entries
                </span>
                <span>
                  <strong>{pack.withExamples.toLocaleString()}</strong>with examples
                </span>
                <span>
                  <strong>{pack.withArticles.toLocaleString()}</strong>with noun articles
                </span>
              </div>
              <p className="pack-license">{pack.license}</p>
              {pack.installed ? (
                <div className="pack-installed">
                  <Check size={17} />
                  In your collection
                  <Link href="/vocabulary">
                    Explore
                    <ArrowRight size={15} />
                  </Link>
                </div>
              ) : (
                <button
                  className="button primary"
                  disabled={!!busy}
                  onClick={() => void install(pack.id)}
                >
                  <Download size={17} />
                  {busy === pack.id ? 'Adding words…' : 'Add to my collection'}
                </button>
              )}
            </div>
          </section>
        ))}
      </div>
      {!remote.data && <div className="loading-panel">Discovering your vocabulary packs…</div>}
      <section className="source-note panel">
        <Sparkles size={22} />
        <div>
          <h2>Good data makes better learning.</h2>
          <p>
            The expanded lexicon selects modern Dutch lemmas from English Wiktionary, extracted by
            Kaikki.org and ranked using Leipzig corpus frequency data. Inflections, obsolete senses
            and quoted passages are filtered out. Dictionary entries keep their source links and
            explicit noun articles.
          </p>
          <p>
            Frequency indicates common usage, not a certified CEFR level. Entries without an
            assessment say so, and examples are included only when present in the source.
          </p>
          <Link className="text-link" href="/about">
            Read the sources & licenses
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </>
  );
}
