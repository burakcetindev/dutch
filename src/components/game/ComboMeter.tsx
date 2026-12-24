import { Flame, Sparkles } from 'lucide-react';
export function ComboMeter({ combo, best }: { combo: number; best: number }) {
  return (
    <div className={`combo-meter ${combo >= 3 ? 'on-a-roll' : ''}`} aria-live="polite">
      <span>
        <Flame size={18} />
        <strong>{combo >= 3 ? 'On a roll!' : 'Build your rhythm'}</strong>
      </span>
      <div aria-label={`${combo} correct answers in a row`} className="combo-pips">
        {[1, 2, 3, 4, 5].map((n) => (
          <i key={n} className={combo >= n ? 'lit' : ''} />
        ))}
      </div>
      <small>
        {combo} in a row · best {best}
        <Sparkles size={14} />
      </small>
    </div>
  );
}
