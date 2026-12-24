'use client';
import { Zap } from 'lucide-react';
import { GameSummary } from '@/types/learning';
export function XPBar({ game, compact = false }: { game: GameSummary; compact?: boolean }) {
  return (
    <div className={`xp-widget ${compact ? 'compact' : ''}`}>
      <span className="level-token">
        <Zap size={compact ? 14 : 18} />
        {game.level}
      </span>
      <div className="xp-copy">
        <div>
          <strong>Level {game.level}</strong>
          <span>{game.xp.toLocaleString()} XP</span>
        </div>
        <progress
          max={game.nextLevelXP}
          value={game.levelXP}
          aria-label={`Level ${game.level} experience`}
        />
        {!compact && <small>{game.nextLevelXP - game.levelXP} XP to your next level</small>}
      </div>
    </div>
  );
}
