'use client';
import { useState } from 'react';
import { Pencil, Trash2, Volume2, ArrowUpRight } from 'lucide-react';
import { formatPracticeSentence } from '@/lib/practice';
import { displayDutch } from '@/lib/review';
import { VocabularyWord } from '@/types/vocabulary';
import { useVocabulary } from '../VocabularyProvider';
import { WordDialog } from './WordDialog';

/** Pronounce Dutch with a browser voice when one is available. */
export function speakDutch(value: string) {
  if (!('speechSynthesis' in window)) return false;
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.lang = 'nl-NL';
  utterance.rate = 0.85;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('nl'));
  if (voice) utterance.voice = voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
  return true;
}

export function WordCard({ word }: { word: VocabularyWord }) {
  const { update, remove, pending, notify } = useVocabulary();
  const [editing, setEditing] = useState(false);
  const [sentence, setSentence] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editedSentence, setEditedSentence] = useState('');
  const [error, setError] = useState('');
  const busy = pending.has(word.id);
  const save = async (work: () => Promise<void>, after?: () => void) => {
    setError('');
    try {
      await work();
      after?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    }
  };
  return (
    <article className="word-card">
      <div className="word-meta">
        <span className="level-badge">{word.level}</span>
        <span className={`status-badge ${word.progress}`}>
          <span />
          {word.progress}
        </span>
      </div>
      <div className="word-title">
        <h2 lang="nl">{displayDutch(word)}</h2>
        <button
          className="icon-button"
          aria-label={`Hear ${word.dutch}`}
          onClick={() => {
            if (!speakDutch(displayDutch(word)))
              notify('Speech is unavailable in this browser. Use the pronunciation link below.');
          }}
        >
          <Volume2 size={18} />
        </button>
      </div>
      <p className="word-meaning">{word.english}</p>
      <p className="word-pos">{word.pos || 'Word or expression'}</p>
      {word.example?.nl && (
        <div className="word-example">
          <p lang="nl">{word.example.nl}</p>
          <p>{word.example.en}</p>
        </div>
      )}
      <div className="word-tags">
        {word.categories.slice(0, 3).map((category) => (
          <span key={category}>{category}</span>
        ))}
      </div>
      <details className="word-details">
        <summary>Details & practice</summary>
        <a
          className="text-link"
          href={`https://youglish.com/pronounce/${encodeURIComponent(word.dutch)}/dutch`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Hear it in context <ArrowUpRight size={14} />
        </a>
        {(word.grammar?.present ||
          word.grammar?.past ||
          word.grammar?.future ||
          word.grammar?.separable) && (
          <dl className="grammar-list">
            {['present', 'past', 'future'].map(
              (tense) =>
                word.grammar?.[tense] && (
                  <div key={tense}>
                    <dt>{tense}</dt>
                    <dd>{word.grammar[tense]}</dd>
                  </div>
                ),
            )}
            {word.grammar?.separable && (
              <div>
                <dt>Verb type</dt>
                <dd>Separable</dd>
              </div>
            )}
          </dl>
        )}
        {word.contexts?.length ? (
          <p className="muted">Contexts: {word.contexts.join(', ')}</p>
        ) : null}
        {word.functions?.length ? (
          <p className="muted">Functions: {word.functions.join(', ')}</p>
        ) : null}
        {word.notes && <p className="personal-note">{word.notes}</p>}
        <ul className="practice-list">
          {word.practice?.map((practice, index) => (
            <li key={`${index}-${practice}`}>
              {editingIndex === index ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void save(
                      () =>
                        update(word.id, {
                          practice: word.practice?.map((value, i) =>
                            i === index ? editedSentence.trim() : value,
                          ),
                        }),
                      () => setEditingIndex(null),
                    );
                  }}
                >
                  <label htmlFor={`edit-practice-${word.id}-${index}`}>
                    Edit practice sentence
                  </label>
                  <textarea
                    id={`edit-practice-${word.id}-${index}`}
                    value={editedSentence}
                    maxLength={10000}
                    required
                    onChange={(event) => setEditedSentence(event.target.value)}
                  />
                  <button
                    className="button secondary small"
                    disabled={busy || !editedSentence.trim()}
                  >
                    Save sentence
                  </button>
                  <button
                    type="button"
                    className="text-link"
                    disabled={busy}
                    onClick={() => setEditingIndex(null)}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <span>{formatPracticeSentence(practice)}</span>
              )}
              <button
                className="icon-button"
                disabled={busy}
                aria-label={`Edit practice sentence ${index + 1}`}
                onClick={() => {
                  setEditingIndex(index);
                  setEditedSentence(formatPracticeSentence(practice));
                }}
              >
                <Pencil size={14} />
              </button>
              <button
                className="icon-button"
                disabled={busy}
                aria-label={`Remove practice sentence ${index + 1}`}
                onClick={() =>
                  void save(() =>
                    update(word.id, { practice: word.practice?.filter((_, i) => i !== index) }),
                  )
                }
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="practice-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (sentence.trim())
              void save(
                () => update(word.id, { practice: [...(word.practice || []), sentence.trim()] }),
                () => setSentence(''),
              );
          }}
        >
          <label htmlFor={`practice-${word.id}`}>Write your own sentence</label>
          <textarea
            id={`practice-${word.id}`}
            value={sentence}
            maxLength={10000}
            onChange={(event) => setSentence(event.target.value)}
            placeholder="Use this word in your day…"
            required
          />
          <button className="button secondary small" disabled={busy || !sentence.trim()}>
            Add sentence
          </button>
        </form>
        {word.reviewCount ? (
          <small className="review-history">
            Reviewed {word.reviewCount} times
            {word.nextReview ? ` · Next: ${new Date(word.nextReview).toLocaleDateString()}` : ''}
          </small>
        ) : null}
      </details>
      <div className="word-actions">
        <label className="sr-only" htmlFor={`progress-${word.id}`}>
          Progress for {word.dutch}
        </label>
        <select
          id={`progress-${word.id}`}
          value={word.progress}
          disabled={busy}
          onChange={(event) =>
            void save(() =>
              update(word.id, { progress: event.target.value as VocabularyWord['progress'] }),
            )
          }
        >
          <option value="new">New</option>
          <option value="learning">Learning</option>
          <option value="mastered">Mastered</option>
        </select>
        <div>
          <button
            className="icon-button"
            disabled={busy}
            aria-label={`Edit ${word.dutch}`}
            onClick={() => setEditing(true)}
          >
            <Pencil size={16} />
          </button>
          <button
            className="icon-button danger"
            disabled={busy}
            aria-label={`Delete ${word.dutch}`}
            onClick={() => {
              if (
                confirm(
                  `Delete “${word.dutch}” and its progress? This cannot be undone. Export or back up your collection first if you need a recovery copy.`,
                )
              )
                void save(() => remove(word.id));
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      {busy && <small role="status">Saving…</small>}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {editing && <WordDialog word={word} onClose={() => setEditing(false)} />}
    </article>
  );
}
