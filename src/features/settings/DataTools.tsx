'use client';
import { useRef, useState } from 'react';
import { Download, Upload, ShieldCheck, DatabaseBackup, RefreshCcw } from 'lucide-react';
import { useVocabulary } from '@/src/components/VocabularyProvider';
import { requestJSON } from '@/src/hooks/useRemote';
function downloadJSON(value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'dutch-complete-recovery.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function DataTools() {
  const { importWords, invalidate, notify, overview } = useVocabulary();
  const file = useRef<HTMLInputElement>(null);
  const recovery = useRef<HTMLInputElement>(null);
  const chooseRecovery = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [backup, setBackup] = useState<{
    version: number;
    vocabulary: unknown[];
    learning?: unknown;
  } | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const [backupName, setBackupName] = useState('');
  const perform = async (key: string, work: () => Promise<void>) => {
    if (busy) return;
    setBusy(key);
    setError('');
    try {
      await work();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to complete that action.');
    } finally {
      setBusy('');
    }
  };
  return (
    <section className="panel data-tools">
      <div className="section-heading">
        <div>
          <span className="eyebrow">YOUR DATA, YOUR LITTLE WORLD</span>
          <h2>Bring your words. Keep them safe.</h2>
        </div>
        <DatabaseBackup size={24} />
      </div>
      <div className="data-actions">
        <button disabled={!!busy || !overview} onClick={() => file.current?.click()}>
          <span className="stat-icon sky">
            <Upload size={20} />
          </span>
          <span>
            <strong>Import vocabulary</strong>
            <small>CSV, JSON, or Excel (.xlsx). Existing progress is preserved.</small>
          </span>
        </button>
        <button
          disabled={!!busy || !overview}
          onClick={() =>
            void perform('export', async () => {
              downloadJSON(await requestJSON('/api/export'));
              notify('Complete recovery file downloaded, including learning progress.');
            })
          }
        >
          <span className="stat-icon violet">
            <Download size={20} />
          </span>
          <span>
            <strong>Download complete recovery file</strong>
            <small>Words, notes, settings, review schedules, XP, badges and sessions.</small>
          </span>
        </button>
        <button
          disabled={!!busy || !overview}
          onClick={() =>
            void perform('csv', async () => {
              const { vocabulary } = await requestJSON('/api/vocabulary-db');
              const { exportVocabularyToCSV } = await import('@/lib/vocabulary');
              exportVocabularyToCSV(vocabulary);
              notify('Word list downloaded as CSV.');
            })
          }
        >
          <span className="stat-icon amber">
            <Download size={20} />
          </span>
          <span>
            <strong>Export word list as CSV</strong>
            <small>Spreadsheet-safe word data. Full game recovery uses JSON.</small>
          </span>
        </button>
        <button
          disabled={!!busy || !overview}
          onClick={() =>
            void perform('backup', async () => {
              const result = await requestJSON('/api/save-state', { method: 'POST', body: '{}' });
              notify(result.message);
            })
          }
        >
          <span className="stat-icon mint">
            <ShieldCheck size={20} />
          </span>
          <span>
            <strong>Create recovery backup</strong>
            <small>Atomic snapshots in the host folder and Docker mirror.</small>
          </span>
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept=".json,.csv,.xlsx"
        hidden
        className="sr-only"
        aria-label="Import vocabulary file"
        onChange={(event) => {
          const selected = event.target.files?.[0];
          event.target.value = '';
          if (selected)
            void perform('import', async () => {
              const { parseFileToVocabulary } = await import('@/lib/vocabulary');
              await importWords(await parseFileToVocabulary(selected));
            });
        }}
      />
      <details className="recovery-details">
        <summary>
          <RefreshCcw size={16} />
          Restore a complete recovery backup
        </summary>
        <p>
          Recovery replaces the current collection and game history with the selected snapshot.
          Download a current recovery file before continuing.
        </p>
        <button
          className="button secondary small"
          disabled={!!busy || !overview}
          ref={chooseRecovery}
          onClick={() => recovery.current?.click()}
        >
          Choose recovery JSON
        </button>
        <input
          ref={recovery}
          type="file"
          accept=".json"
          hidden
          className="sr-only"
          aria-label="Choose complete recovery file"
          onChange={(event) => {
            const selected = event.target.files?.[0];
            event.target.value = '';
            setBackup(null);
            setConfirmation('');
            setBackupName('');
            if (selected)
              void perform('read', async () => {
                if (selected.size > 50 * 1024 * 1024)
                  throw new Error('Recovery files must be under 50 MB.');
                let parsed;
                try {
                  parsed = JSON.parse(await selected.text());
                } catch {
                  throw new Error(
                    'This file is not valid JSON. Choose a complete recovery JSON file.',
                  );
                }
                if (
                  !parsed ||
                  typeof parsed !== 'object' ||
                  parsed.version !== 2 ||
                  !Array.isArray(parsed.vocabulary) ||
                  !parsed.learning
                )
                  throw new Error(
                    'Choose a complete version 2 recovery file. Other word files belong in Import.',
                  );
                setBackup(parsed);
                setBackupName(selected.name);
                setConfirmation('');
              });
          }}
        />
        {backup && (
          <div className="restore-preview">
            <p>
              Selected backup: <strong>{backupName}</strong>
            </p>
            <strong>
              {backup.vocabulary.length.toLocaleString()} words + complete learning history
            </strong>
            <label>
              Type RESTORE to replace current data
              <input
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="off"
              />
            </label>
            <button
              className="button danger-button"
              disabled={busy !== '' || confirmation !== 'RESTORE'}
              onClick={() =>
                void perform('restore', async () => {
                  await requestJSON('/api/restore', {
                    method: 'POST',
                    body: JSON.stringify({ backup, confirmation }),
                  });
                  setBackup(null);
                  setConfirmation('');
                  invalidate(true);
                  notify(
                    'Recovery complete. Your saved collection and learning history are restored.',
                  );
                })
              }
            >
              Restore this snapshot
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={!!busy}
              onClick={() => {
                setBackup(null);
                setConfirmation('');
                setBackupName('');
                chooseRecovery.current?.focus();
              }}
            >
              Cancel restore
            </button>
          </div>
        )}
      </details>
      {busy && (
        <p className="saving-indicator" role="status">
          {busy === 'import' ? 'Validating and importing your words…' : 'Working on your data…'}
        </p>
      )}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
