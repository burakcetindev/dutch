'use client';
import { useId, useRef, useState } from 'react';
import { Film, X } from 'lucide-react';
import { stopPronunciation } from '@/src/features/pronunciation/playback';

const easyDutch = {
  cafe: {
    title: 'Order coffee in Dutch',
    id: 'IZhv43hKpdc',
    start: 44,
  },
  conversation: {
    title: 'Small talk in slow Dutch',
    id: 'iA61Z0BAI90',
    start: 0,
  },
};

function youGlishTerm(word: string) {
  const clean = word
    .normalize('NFC')
    .trim()
    .replace(/^(de|het)\s+(?=\S)/i, '')
    .slice(0, 100);
  return /[\p{L}\p{N}]/u.test(clean) ? encodeURIComponent(clean) : '';
}

type Source = 'word' | keyof typeof easyDutch;
export function VideoExamples({ word }: { word: string }) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [source, setSource] = useState<Source | null>(null);
  const term = youGlishTerm(word);
  const search = `https://youglish.com/pronounce/${term}/dutch/all`;
  const clip = source && source !== 'word' ? easyDutch[source] : null;
  // This is the player URL used by the YouGlish widget. Load the iframe directly
  // so third-party JavaScript runs on its own origin instead of on the Woord page.
  const frame = clip
    ? `https://www.youtube-nocookie.com/embed/${clip.id}?start=${clip.start}&rel=0`
    : `${search}/emb=1&e_id=woord&e_comp=94&e_h=500&e_start=0&e_rest_mode=1`;

  return (
    <>
      <button
        type="button"
        className="button secondary small video-trigger"
        ref={trigger}
        onClick={() => {
          stopPronunciation();
          setSource(term ? 'word' : 'conversation');
          dialog.current?.showModal();
        }}
      >
        <Film size={16} aria-hidden="true" /> Watch real Dutch
      </button>
      <dialog
        ref={dialog}
        className="video-dialog"
        aria-labelledby={titleId}
        onClose={() => {
          setSource(null);
          trigger.current?.focus();
        }}
      >
        <div className="video-heading">
          <h2 id={titleId}>Dutch in real life</h2>
          <form method="dialog">
            <button type="submit" className="icon-button" aria-label="Close video examples">
              <X size={20} aria-hidden="true" />
            </button>
          </form>
        </div>
        <div className="video-sources" role="group" aria-label="Video sources">
          {term && (
            <button
              type="button"
              className="button secondary small"
              aria-pressed={source === 'word'}
              onClick={() => setSource('word')}
            >
              YouGlish · this word
            </button>
          )}
          <button
            type="button"
            className="button secondary small"
            aria-pressed={source === 'cafe'}
            onClick={() => setSource('cafe')}
          >
            Easy Dutch · Café
          </button>
          <button
            type="button"
            className="button secondary small"
            aria-pressed={source === 'conversation'}
            onClick={() => setSource('conversation')}
          >
            Easy Dutch · Small talk
          </button>
        </div>
        {source && (
          <>
            <iframe
              className={clip ? 'video-player' : 'video-player video-player-word'}
              key={source}
              title={clip?.title || 'YouGlish Dutch word examples'}
              src={frame}
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allowFullScreen
              allow="encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <p className="muted video-fallback">
              If the player is unavailable,{' '}
              <a
                href={clip ? `https://www.youtube.com/watch?v=${clip.id}&t=${clip.start}s` : search}
              >
                open this example on {clip ? 'YouTube' : 'YouGlish'}
              </a>
              .
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
