'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Square, Volume2 } from 'lucide-react';
import type { VocabularyWord } from '@/types/vocabulary';
import { localDutchVoices, playRecording, speakLocally, stopPronunciation } from './playback';

const voiceKey = 'woord-dutch-voice';

export function PronunciationMenu({
  word,
  sentence,
  audio,
}: {
  word?: string;
  sentence?: string;
  audio?: VocabularyWord['audio'];
}) {
  const owner = useRef(Symbol('pronunciation'));
  const attempt = useRef({ sequence: 0 });
  const summary = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [preferred, setPreferred] = useState('');
  const [playing, setPlaying] = useState('');
  const [error, setError] = useState('');
  const bundled = audio?.url.startsWith('/audio/') ? audio : undefined;
  const voice =
    voices.find((entry) => entry.voiceURI === preferred) ||
    voices.find((entry) => entry.default) ||
    voices.find((entry) => entry.lang.toLowerCase() === 'nl-nl') ||
    voices[0];

  useEffect(() => {
    if (!open) return;
    const refresh = () => setVoices(localDutchVoices());
    refresh();
    try {
      setPreferred(localStorage.getItem(voiceKey) || '');
    } catch {
      /* Optional preference. */
    }
    window.speechSynthesis?.addEventListener('voiceschanged', refresh);
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', refresh);
  }, [open]);

  useEffect(() => {
    const token = owner.current;
    const request = attempt.current;
    return () => {
      request.sequence++;
      stopPronunciation(token);
    };
  }, [word, sentence, audio?.url]);

  if (!word && !sentence) return null;

  function stop() {
    attempt.current.sequence++;
    stopPronunciation(owner.current);
    setPlaying('');
  }

  async function listen(label: string, work: () => Promise<void>) {
    const playback = ++attempt.current.sequence;
    setError('');
    setPlaying(label);
    try {
      await work();
    } catch (failure) {
      if (attempt.current.sequence === playback)
        setError(failure instanceof Error ? failure.message : 'Pronunciation is unavailable.');
    } finally {
      if (attempt.current.sequence === playback) setPlaying('');
    }
  }

  return (
    <details
      className="pronunciation-menu"
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
        if (!event.currentTarget.open) stop();
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !event.currentTarget.open) return;
        event.stopPropagation();
        event.currentTarget.open = false;
        summary.current?.focus();
      }}
    >
      <summary
        ref={summary}
        aria-label={word ? `Pronunciation for ${word}` : 'Sentence pronunciation'}
      >
        <Volume2 size={17} aria-hidden="true" />
        Pronunciation
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      {open && (
        <div className="pronunciation-controls">
          <div className="pronunciation-actions">
            {word && (
              <button
                type="button"
                className="button secondary small"
                disabled={!bundled && !voice}
                onClick={() =>
                  void listen('word', () =>
                    bundled
                      ? playRecording(bundled, owner.current)
                      : speakLocally(word, voice!, owner.current),
                  )
                }
              >
                <Volume2 size={15} aria-hidden="true" /> Listen to word
              </button>
            )}
            {sentence && (
              <button
                type="button"
                className="button secondary small"
                disabled={!voice}
                onClick={() =>
                  void listen('sentence', () => speakLocally(sentence, voice!, owner.current))
                }
              >
                <Volume2 size={15} aria-hidden="true" /> Listen to sentence
              </button>
            )}
            {audio && !bundled && (
              <button
                type="button"
                className="button secondary small"
                onClick={() => void listen('recording', () => playRecording(audio, owner.current))}
              >
                <Volume2 size={15} aria-hidden="true" /> Online recording
              </button>
            )}
            {playing && (
              <button type="button" className="button secondary small" onClick={stop}>
                <Square size={13} aria-hidden="true" /> Stop
              </button>
            )}
          </div>
          {voices.length > 1 && (
            <label>
              Dutch device voice
              <select
                value={voice?.voiceURI}
                onChange={(event) => {
                  const uri = event.target.value;
                  setPreferred(uri);
                  try {
                    localStorage.setItem(voiceKey, uri);
                  } catch {
                    /* Optional preference. */
                  }
                }}
              >
                {voices.map((item) => (
                  <option key={item.voiceURI} value={item.voiceURI}>
                    {item.name} ({item.lang})
                  </option>
                ))}
              </select>
            </label>
          )}
          {!voice && (!bundled || sentence) && (
            <p className="muted">
              Enable a Dutch voice in your device’s speech settings to listen offline.
            </p>
          )}
          {audio && (
            <small>
              <a href={audio.sourceUrl} target="_blank" rel="noopener noreferrer">
                Recording credit
              </a>
              {' · '}
              {audio.attribution} · {audio.license}
            </small>
          )}
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </details>
  );
}
