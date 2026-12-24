'use client';
import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';

export function SentenceTiles({
  tiles,
  disabled,
  onAnswer,
}: {
  tiles: string[];
  disabled: boolean;
  onAnswer: (sentence: string) => void;
}) {
  const [picked, setPicked] = useState<number[]>([]);
  return (
    <div className="sentence-builder">
      <div className="built-sentence" role="group" aria-label="Your sentence" lang="nl">
        {picked.length ? (
          picked.map((index) => (
            <button
              type="button"
              className="sentence-tile"
              key={index}
              disabled={disabled}
              aria-label={`Remove ${tiles[index]}`}
              onClick={() => setPicked(picked.filter((tile) => tile !== index))}
            >
              {tiles[index]}
            </button>
          ))
        ) : (
          <span className="muted" lang="en">
            Select the tiles in sentence order.
          </span>
        )}
      </div>
      <div className="sentence-bank" role="group" aria-label="Available words" lang="nl">
        {tiles.map((tile, index) => {
          const used = picked.includes(index);
          return (
            <button
              type="button"
              className="sentence-tile"
              disabled={disabled}
              aria-disabled={used}
              tabIndex={used ? -1 : undefined}
              key={index}
              onClick={() => {
                if (!used) setPicked([...picked, index]);
              }}
            >
              {tile}
            </button>
          );
        })}
      </div>
      <div className="sentence-actions">
        <button
          type="button"
          className="button secondary"
          disabled={disabled || !picked.length}
          onClick={() => setPicked([])}
        >
          <RotateCcw size={16} aria-hidden="true" /> Reset
        </button>
        <button
          type="button"
          className="button primary"
          disabled={disabled || picked.length !== tiles.length}
          onClick={() => onAnswer(picked.map((index) => tiles[index]).join(' '))}
        >
          Check answer <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
