'use client';
/** A small original SVG fox; its motion is decorative and respects reduced-motion settings. */
export function Mascot({ celebrating = false }: { celebrating?: boolean }) {
  return (
    <div className={`mascot-scene ${celebrating ? 'celebrating' : ''}`} aria-hidden="true">
      <div className="mascot-orbit orbit-a" />
      <div className="mascot-orbit orbit-b" />
      <span className="scene-star star-a">✦</span>
      <span className="scene-star star-b">✧</span>
      <span className="scene-star star-c">✦</span>
      <svg className="fox-mascot" viewBox="0 0 240 240" fill="none">
        <ellipse cx="121" cy="210" rx="68" ry="13" fill="#24105f" opacity=".15" />
        <path d="M158 174c64-56 79 15 34 29-19 6-37-4-48-14" fill="#e1762f" />
        <path d="M195 161c28 15 14 42-11 43 7-14 3-28 11-43" fill="#fff1dc" />
        <path d="M75 132c-12 30-12 61-1 75 17 16 75 13 87-2 9-17 4-49-9-74" fill="#f59d43" />
        <ellipse cx="117" cy="175" rx="27" ry="33" fill="#fff1dc" />
        <path d="M57 89 53 24 96 53M145 51l44-28-3 68" fill="#ef8d36" />
        <path d="M64 69 62 39l25 21M155 60l24-21-2 34" fill="#7f3b49" />
        <path
          d="M56 77c11-34 109-35 132 1 11 22 3 66-29 83-23 13-65 12-88-8-22-17-24-54-15-76"
          fill="#f6a24b"
        />
        <path
          d="M58 93c8 2 38 13 58 45 21-30 52-43 72-46 2 35-20 73-69 73-43 0-63-31-61-72"
          fill="#fff3df"
        />
        <path
          d="M80 99c5-7 14-7 19 0M140 99c5-7 14-7 19 0"
          stroke="#41244a"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="m110 126 9 10 10-10c-4-5-15-5-19 0" fill="#41244a" />
        <path d="M108 143c6 6 16 6 23 0" stroke="#41244a" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="77" cy="117" rx="12" ry="6" fill="#f4a1a0" opacity=".65" />
        <ellipse cx="161" cy="117" rx="12" ry="6" fill="#f4a1a0" opacity=".65" />
        <path d="M72 207h24m44 0h24" stroke="#bc6c35" strokeWidth="8" strokeLinecap="round" />
        <path
          d="m58 154 12 17m96-17-12 17"
          stroke="#e88a39"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path d="m114 32 7-17 8 17-8 9z" fill="#ffe5a7" />
      </svg>
      <span className="mascot-word">
        lekker bezig! <small>you’re doing great</small>
      </span>
    </div>
  );
}
