'use client';
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { VocabularyWord } from '@/types/vocabulary';
import { levels } from '@/lib/validation';
import { useVocabulary } from '../VocabularyProvider';

/** Native modal supplies focus trapping, Escape dismissal, and focus restoration. */
export function WordDialog({ word, onClose }: { word?: VocabularyWord; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { importWords, update } = useVocabulary();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) || '').trim();
    const updates = {
      dutch: value('dutch'),
      english: value('english'),
      pos: value('pos'),
      level: value('level') as VocabularyWord['level'],
      categories: value('categories')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
      notes: value('notes'),
      example: { nl: value('exampleNL'), en: value('exampleEN') },
      grammar: {
        present: value('present'),
        past: value('past'),
        future: value('future'),
        separable: data.get('separable') === 'on',
      },
    };
    setSaving(true);
    setError('');
    try {
      if (word) await update(word.id, updates);
      else
        await importWords([{ ...updates, id: crypto.randomUUID(), progress: 'new', practice: [] }]);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save word.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <dialog
      ref={ref}
      className="word-dialog"
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        if (saving) event.preventDefault();
        else onClose();
      }}
    >
      <div className="dialog-heading">
        <div>
          <span className="eyebrow">YOUR COLLECTION</span>
          <h2 id="dialog-title">{word ? 'Edit word' : 'Add a word'}</h2>
        </div>
        <button
          className="icon-button"
          aria-label="Close dialog"
          disabled={saving}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>
            Dutch word <span>*</span>
            <input
              name="dutch"
              required
              maxLength={255}
              defaultValue={word?.dutch}
              placeholder="e.g. de fiets"
              autoFocus
            />
            <small>Include de or het with nouns.</small>
          </label>
          <label>
            English meaning <span>*</span>
            <input
              name="english"
              required
              maxLength={255}
              defaultValue={word?.english}
              placeholder="the bicycle"
            />
          </label>
          <label>
            Learning level
            <select name="level" defaultValue={word?.level || 'A1-A2'}>
              {levels.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Part of speech
            <input
              name="pos"
              maxLength={100}
              defaultValue={word?.pos}
              placeholder="noun, verb, adjective…"
            />
          </label>
        </div>
        <label>
          Categories
          <input
            name="categories"
            defaultValue={word?.categories.join(', ')}
            placeholder="Travel, Daily life (comma separated)"
          />
        </label>
        <label>
          Dutch example
          <textarea
            name="exampleNL"
            maxLength={10000}
            defaultValue={word?.example?.nl}
            placeholder="Ik ga met de fiets naar mijn werk."
          />
        </label>
        <label>
          English example
          <textarea
            name="exampleEN"
            maxLength={10000}
            defaultValue={word?.example?.en}
            placeholder="I cycle to work."
          />
        </label>
        <details>
          <summary>Grammar & personal notes</summary>
          <div className="form-grid">
            <label>
              Present tense
              <input name="present" defaultValue={word?.grammar?.present} />
            </label>
            <label>
              Past tense
              <input name="past" defaultValue={word?.grammar?.past} />
            </label>
            <label>
              Future tense
              <input name="future" defaultValue={word?.grammar?.future} />
            </label>
          </div>
          <label className="checkbox-label">
            <input type="checkbox" name="separable" defaultChecked={word?.grammar?.separable} />{' '}
            Separable verb
          </label>
          <label>
            Notes
            <textarea name="notes" maxLength={10000} defaultValue={word?.notes} />
          </label>
        </details>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="button primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save word'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
