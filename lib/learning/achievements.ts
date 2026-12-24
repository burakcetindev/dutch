export const achievementDefinitions = [
  {
    key: 'first-step',
    title: 'First spark',
    description: 'Finish your first learning challenge.',
    icon: 'sparkles',
    target: 1,
    metric: 'reviews',
  },
  {
    key: 'word-explorer',
    title: 'Word explorer',
    description: 'Recall 50 different words correctly.',
    icon: 'compass',
    target: 50,
    metric: 'learned',
  },
  {
    key: 'century',
    title: 'A hundred sparks',
    description: 'Complete 100 learning challenges.',
    icon: 'flame',
    target: 100,
    metric: 'reviews',
  },
  {
    key: 'article-ace',
    title: 'Article ace',
    description: 'Answer 50 noun-article challenges correctly.',
    icon: 'gem',
    target: 50,
    metric: 'articles',
  },
  {
    key: 'steady-week',
    title: 'A steady week',
    description: 'Practise on seven consecutive days.',
    icon: 'calendar',
    target: 7,
    metric: 'bestStreak',
  },
  {
    key: 'perfect-run',
    title: 'Clean sweep',
    description: 'Finish a session of at least five challenges with every answer correct.',
    icon: 'crown',
    target: 1,
    metric: 'perfect',
  },
  {
    key: 'thousand-club',
    title: 'A growing world',
    description: 'Reach 1,000 learning XP.',
    icon: 'trophy',
    target: 1000,
    metric: 'xp',
  },
  {
    key: 'first-ten',
    title: 'Ten in the bank',
    description: 'Remember 10 different words correctly.',
    icon: 'book',
    target: 10,
    metric: 'learned',
  },
  {
    key: 'all-rounder',
    title: 'All-rounder',
    description: 'Answer four different exercise formats correctly.',
    icon: 'shapes',
    target: 4,
    metric: 'formats',
  },
  {
    key: 'sentence-builder',
    title: 'Sentence builder',
    description: 'Fill in 10 missing Dutch words correctly.',
    icon: 'pen',
    target: 10,
    metric: 'cloze',
  },
  {
    key: 'listening-ear',
    title: 'A listening ear',
    description: 'Finish 10 listening challenges with a correct answer.',
    icon: 'headphones',
    target: 10,
    metric: 'listening',
  },
  {
    key: 'keep-coming-back',
    title: 'Three days running',
    description: 'Practise three days in a row.',
    icon: 'calendar',
    target: 3,
    metric: 'bestStreak',
  },
] as const;

export function levelProgress(xp: number) {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1;
  return {
    level,
    levelXP: xp - 100 * (level - 1) ** 2,
    nextLevelXP: 100 * level ** 2 - 100 * (level - 1) ** 2,
  };
}

/** A streak stays current through yesterday so a new morning never erases it. */
export function streaks(days: string[], today: string) {
  const unique = [...new Set(days)].sort();
  let bestStreak = 0;
  let run = 0;
  let previous = '';
  for (const day of unique) {
    run = previous && Date.parse(day) - Date.parse(previous) === 86400000 ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previous = day;
  }
  const latest = unique[unique.length - 1];
  const difference = latest ? (Date.parse(today) - Date.parse(latest)) / 86400000 : Infinity;
  return { streak: difference === 0 || difference === 1 ? run : 0, bestStreak };
}

export function localDay(now: Date, timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
