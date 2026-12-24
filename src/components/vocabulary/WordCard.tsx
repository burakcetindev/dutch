'use client';
import { useState } from 'react';
import { Pencil, Trash2, Volume2, ArrowUpRight, Star, Pause, Play, BookOpen } from 'lucide-react';
import { VocabularyWord } from '@/types/vocabulary';
import { articleFor, frequencyLabel, lemma, levelLabel } from '@/lib/learning/labels';
import { formatPracticeSentence } from '@/lib/practice';
import { useVocabulary } from '../VocabularyProvider';
import { WordDialog } from './WordDialog';
import { playRecording } from './pronunciation';

export function WordCard({ word }: { word: VocabularyWord }) {
  const { update, remove, pending } = useVocabulary();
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
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to save.');
    }
  };
  const change = (updates: Partial<VocabularyWord>) => update(word.id, updates, word.updatedAt);
  const article = articleFor(word);
  return (
    <article className={`word-card ${word.suspended ? 'is-paused' : ''}`}>
      <div className="word-meta">
        <span
          className="level-badge"
          title={
            word.level === 'unassessed'
              ? 'No CEFR assessment is claimed for this dictionary entry.'
              : 'Learning label from this collection.'
          }
        >
          {word.level === 'unassessed'
            ? frequencyLabel(word.frequencyRank)
            : levelLabel(word.level)}
        </span>
        <button
          className={`icon-button favorite-button ${word.starred ? 'selected' : ''}`}
          aria-label={`${word.starred ? 'Unstar' : 'Star'} ${word.dutch}`}
          aria-pressed={!!word.starred}
          disabled={busy}
          onClick={() => void save(() => change({ starred: !word.starred }))}
        >
          <Star size={17} fill={word.starred ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="word-title">
        <h2 lang="nl">
          {article && <span className="word-article">{article} </span>}
          {article ? lemma(word) : word.dutch}
        </h2>
        {word.audio && (
          <button
            className="icon-button"
            aria-label={`Hear ${word.dutch}`}
            onClick={() => void save(() => playRecording(word.audio!))}
          >
            <Volume2 size={18} />
          </button>
        )}
      </div>
      <p className="word-meaning">{word.english}</p>
      <p className="word-pos">
        {word.pos || 'Word or expression'}
        {word.suspended ? ' · paused' : ''}
      </p>
      <div className="card-context">
        {word.example?.nl ? (
          <div className="word-example">
            <p lang="nl">{word.example.nl}</p>
            <p>{word.example.en}</p>
          </div>
        ) : (
          <div className="context-placeholder">
            <BookOpen size={16} />
            <span>
              Make it yours with a sentence.<small>Add one in the word details.</small>
            </span>
          </div>
        )}
      </div>
      <div className="word-tags">
        {word.categories.slice(0, 2).map((category) => (
          <span key={category}>{category}</span>
        ))}
      </div>
      <details className="word-details">
        <summary>Details & practice</summary>
        {word.example?.nl && (
          <div className="word-example full-example">
            <p lang="nl">{word.example.nl}</p>
            <p>{word.example.en}</p>
          </div>
        )}
        {word.meanings && word.meanings.length > 1 && (
          <div className="meaning-list">
            <h3>Other meanings</h3>
            <ul>
              {word.meanings
                .filter((meaning) => meaning !== word.english)
                .map((meaning) => (
                  <li key={meaning}>{meaning}</li>
                ))}
            </ul>
          </div>
        )}
        <dl className="grammar-list">
          {word.forms?.plural && (
            <div>
              <dt>Plural</dt>
              <dd lang="nl">{word.forms.plural}</dd>
            </div>
          )}
          {word.forms?.ipa && (
            <div>
              <dt>Pronunciation</dt>
              <dd>{word.forms.ipa}</dd>
            </div>
          )}
          {['present', 'past', 'future'].map(
            (tense) =>
              word.grammar?.[tense] && (
                <div key={tense}>
                  <dt>{tense}</dt>
                  <dd lang="nl">{word.grammar[tense]}</dd>
                </div>
              ),
          )}
          {word.forms?.pastParticiple && (
            <div>
              <dt>Past participle</dt>
              <dd lang="nl">{word.forms.pastParticiple}</dd>
            </div>
          )}
          {word.grammar?.separable && (
            <div>
              <dt>Verb type</dt>
              <dd>Separable</dd>
            </div>
          )}
        </dl>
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
                        change({
                          practice: word.practice?.map((value, i) =>
                            i === index ? editedSentence.trim() : value,
                          ),
                        }),
                      () => setEditingIndex(null),
                    );
                  }}
                >
                  <label htmlFor={`edit-${word.id}-${index}`}>Edit practice sentence</label>
                  <textarea
                    id={`edit-${word.id}-${index}`}
                    value={editedSentence}
                    required
                    maxLength={10000}
                    onChange={(event) => setEditedSentence(event.target.value)}
                  />
                  <button
                    className="button secondary small"
                    disabled={busy || !editedSentence.trim()}
                  >
                    Save sentence
                  </button>
                  <button type="button" className="text-link" onClick={() => setEditingIndex(null)}>
                    Cancel
                  </button>
                </form>
              ) : (
                <span>{formatPracticeSentence(practice)}</span>
              )}
              <button
                className="icon-button"
                aria-label={`Edit practice sentence ${index + 1}`}
                disabled={busy}
                onClick={() => {
                  setEditingIndex(index);
                  setEditedSentence(formatPracticeSentence(practice));
                }}
              >
                <Pencil size={14} />
              </button>
              <button
                className="icon-button danger"
                aria-label={`Remove practice sentence ${index + 1}`}
                disabled={busy}
                onClick={() =>
                  void save(
                    () => change({ practice: word.practice?.filter((_, i) => i !== index) }),
                    () => setEditingIndex(null),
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
                () => change({ practice: [...(word.practice || []), sentence.trim()] }),
                () => setSentence(''),
              );
          }}
        >
          <label htmlFor={`practice-${word.id}`}>Write your own sentence</label>
          <textarea
            id={`practice-${word.id}`}
            value={sentence}
            maxLength={10000}
            required
            placeholder="Use this word in your day…"
            onChange={(event) => setSentence(event.target.value)}
          />
          <button className="button secondary small" disabled={busy || !sentence.trim()}>
            Add sentence
          </button>
        </form>
        {word.reviewCount ? (
          <small className="review-history">
            Reviewed {word.reviewCount} times
            {word.nextReview ? ` · Next ${new Date(word.nextReview).toLocaleDateString()}` : ''}
          </small>
        ) : null}
        {word.source && (
          <div className="word-source">
            <a href={word.source.url} target="_blank" rel="noopener noreferrer">
              Dictionary source <ArrowUpRight size={13} />
            </a>
            <small>
              {word.source.license} · {word.source.attribution}
            </small>
          </div>
        )}
        {word.audio && (
          <div className="word-source">
            <a href={word.audio.sourceUrl} target="_blank" rel="noopener noreferrer">
              Pronunciation credit <ArrowUpRight size={13} />
            </a>
            <small>
              {word.audio.attribution} · {word.audio.license}. Online recordings load only when
              played.
            </small>
          </div>
        )}
        <button
          className="text-link"
          disabled={busy}
          onClick={() => void save(() => change({ suspended: !word.suspended }))}
        >
          {word.suspended ? <Play size={14} /> : <Pause size={14} />}
          {word.suspended ? 'Include in practice again' : 'Pause in practice'}
        </button>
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
            void save(() => change({ progress: event.target.value as VocabularyWord['progress'] }))
          }
        >
          <option value="new">New</option>
          <option value="learning">Learning</option>
          <option value="mastered">Mastered</option>
        </select>
        <div>
          <button
            className="icon-button"
            aria-label={`Edit ${word.dutch}`}
            disabled={busy}
            onClick={() => setEditing(true)}
          >
            <Pencil size={16} />
          </button>
          <button
            className="icon-button danger"
            aria-label={`Delete ${word.dutch}`}
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  `Remove “${word.dutch}” and its personal notes? Completed learning activity is kept. A recovery backup can restore the word.`,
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
