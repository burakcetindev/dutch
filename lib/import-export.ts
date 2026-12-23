import { parse } from 'csv-parse/sync';
import { VocabularyWord } from '@/types/vocabulary';
import { levels, validateWords, ValidationError } from './validation';

const list = (value: unknown): unknown => {
  if (Array.isArray(value)) return value;
  if (value == null || value === '') return [];
  if (typeof value !== 'string') return value;
  if (value.trim().startsWith('[')) {
    try {
      return JSON.parse(value);
    } catch {
      throw new ValidationError('Invalid JSON list in import.');
    }
  }
  return value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
};

/** Normalize legacy CSV headers and JSON backups through the same validated format. */
export function parseRows(rows: unknown[]): VocabularyWord[] {
  const normalized = rows.map((raw, index) => {
    if (!raw || typeof raw !== 'object')
      throw new ValidationError(`Row ${index + 1} must be an object.`);
    const r = raw as Record<string, any>;
    const get = (...keys: string[]) =>
      keys.map((k) => r[k]).find((v) => v !== undefined && v !== null && v !== '');
    const level = String(get('level', 'Level') || 'A1-A2')
      .trim()
      .toUpperCase()
      .replace(/^([ABC][12])\s+([ABC][12])$/, '$1-$2');
    if (!levels.includes(level as any))
      throw new ValidationError(`Row ${index + 1}: invalid CEFR level ${level}.`);
    return {
      id: get('id', 'ID'),
      dutch: get('dutch', 'Dutch', 'Dutch Word'),
      english: get('english', 'English', 'English Translation'),
      pos: get('pos', 'POS', 'Part of Speech', 'Grammar Note') || '',
      level,
      categories: list(get('categories', 'Categories', 'Category')),
      functions: list(get('functions', 'Functions')),
      contexts: list(get('contexts', 'Contexts')),
      practice: list(get('practice', 'Practice', 'Practice Sentences')),
      example: {
        nl:
          r.example?.nl ||
          get('example_nl', 'exampleNL', 'Example (NL)', 'Example Sentence (Dutch)') ||
          '',
        en:
          r.example?.en ||
          get('example_en', 'exampleEN', 'Example (EN)', 'Example Sentence (English)') ||
          '',
      },
      grammar: r.grammar || {
        present: get('grammar_present', 'Present Tense'),
        past: get('grammar_past', 'Past Tense'),
        future: get('grammar_future', 'Future Tense'),
        separable: ['true', true].includes(get('grammar_separable', 'Separable')),
      },
      progress: get('progress', 'Progress') || 'new',
      notes: get('notes', 'Notes') || '',
      createdAt: get('createdAt', 'created_at', 'Created At'),
      lastReviewed: get('lastReviewed', 'last_reviewed', 'Last Reviewed'),
      nextReview: get('nextReview', 'next_review', 'Next Review'),
      intervalDays: Number(get('intervalDays', 'interval_days', 'Interval Days') || 0),
      reviewCount: Number(get('reviewCount', 'review_count', 'Review Count') || 0),
    };
  });
  return validateWords(normalized);
}

/** Parse RFC 4180 CSV, including quoted commas, escaped quotes, BOMs, and newlines. */
export function parseCSV(content: string): VocabularyWord[] {
  try {
    return parseRows(
      parse(content, {
        columns: true,
        bom: true,
        skip_empty_lines: true,
        max_record_size: 1000000,
        trim: true,
      }),
    );
  } catch (error) {
    throw new ValidationError(error instanceof Error ? error.message : 'Invalid CSV.');
  }
}

/** Accept plain arrays and versioned backups without dropping grammar or timestamps. */
export function parseJSON(content: string): VocabularyWord[] {
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new ValidationError('Invalid JSON file.');
  }
  const rows = Array.isArray(parsed) ? parsed : parsed?.vocabulary;
  if (!Array.isArray(rows))
    throw new ValidationError('JSON must contain a word array or a vocabulary array.');
  return parseRows(rows);
}

/** Write every field using quoted cells and JSON lists for lossless CSV round trips. */
export function vocabularyCSV(words: VocabularyWord[]): string {
  const headers = [
    'ID',
    'Dutch',
    'English',
    'Part of Speech',
    'Level',
    'Categories',
    'Functions',
    'Contexts',
    'Example (NL)',
    'Example (EN)',
    'Progress',
    'Practice',
    'Notes',
    'Present Tense',
    'Past Tense',
    'Future Tense',
    'Separable',
    'Created At',
    'Last Reviewed',
    'Next Review',
    'Interval Days',
    'Review Count',
  ];
  const quote = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = words.map((w) => [
    w.id,
    w.dutch,
    w.english,
    w.pos,
    w.level,
    JSON.stringify(w.categories),
    JSON.stringify(w.functions || []),
    JSON.stringify(w.contexts || []),
    w.example?.nl,
    w.example?.en,
    w.progress,
    JSON.stringify(w.practice || []),
    w.notes,
    w.grammar?.present,
    w.grammar?.past,
    w.grammar?.future,
    !!w.grammar?.separable,
    w.createdAt,
    w.lastReviewed,
    w.nextReview,
    w.intervalDays || 0,
    w.reviewCount || 0,
  ]);
  return '\uFEFF' + [headers, ...rows].map((row) => row.map(quote).join(',')).join('\r\n');
}
