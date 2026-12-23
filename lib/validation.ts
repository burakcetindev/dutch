import { CEFRLevel, VocabularyWord } from '@/types/vocabulary';

export class ValidationError extends Error {}
export const levels: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'A1-A2', 'B1-B2', 'C1-C2'];
const statuses = ['new', 'learning', 'mastered'];

/** Validate bounded text without silently truncating user data. */
export function text(value: unknown, field: string, max = 10000, required = false): string {
  if (value == null && !required) return '';
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) {
    throw new ValidationError(
      `${field} must be ${required ? 'non-empty ' : ''}text, at most ${max} characters.`,
    );
  }
  return value.trim().normalize('NFC');
}

/** Normalize and deduplicate a bounded list of strings. */
export function stringList(value: unknown, field: string): string[] {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > 500)
    throw new ValidationError(`${field} must be a list of at most 500 strings.`);
  const seen = new Set<string>();
  return value
    .map((v) => text(v, field))
    .filter((v) => {
      if (!v || seen.has(v.toLocaleLowerCase('nl'))) return false;
      seen.add(v.toLocaleLowerCase('nl'));
      return true;
    });
}

/** Validate only editable fields; server-owned review timestamps cannot be forged. */
export function validateUpdates(input: unknown): Partial<VocabularyWord> {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new ValidationError('Updates must be an object.');
  const raw = input as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const key of ['dutch', 'english', 'pos', 'notes'] as const) {
    if (key in raw)
      result[key] = text(
        raw[key],
        key,
        key === 'notes' ? 10000 : key === 'pos' ? 100 : 255,
        key === 'dutch' || key === 'english',
      );
  }
  for (const key of ['categories', 'functions', 'contexts', 'practice'] as const) {
    if (key in raw) result[key] = stringList(raw[key], key);
  }
  if ('level' in raw) {
    if (!levels.includes(raw.level as CEFRLevel))
      throw new ValidationError('Choose a valid CEFR level.');
    result.level = raw.level;
  }
  if ('progress' in raw) {
    if (!statuses.includes(raw.progress as string))
      throw new ValidationError('Choose new, learning, or mastered.');
    result.progress = raw.progress;
  }
  if ('example' in raw) {
    if (!raw.example || typeof raw.example !== 'object')
      throw new ValidationError('Example must contain nl and en text.');
    const example = raw.example as Record<string, unknown>;
    result.example = {
      nl: text(example.nl, 'Dutch example'),
      en: text(example.en, 'English example'),
    };
  }
  if ('grammar' in raw) {
    if (!raw.grammar || typeof raw.grammar !== 'object')
      throw new ValidationError('Grammar must be an object.');
    const grammar = raw.grammar as Record<string, unknown>;
    if (grammar.separable != null && typeof grammar.separable !== 'boolean')
      throw new ValidationError('Separable must be a boolean.');
    result.grammar = {
      present: text(grammar.present, 'Present tense'),
      past: text(grammar.past, 'Past tense'),
      future: text(grammar.future, 'Future tense'),
      separable: grammar.separable ?? false,
    };
  }
  if (!Object.keys(result).length) throw new ValidationError('No editable fields provided.');
  return result;
}

/** Validate a complete import before beginning a database transaction. */
export function validateWords(input: unknown): VocabularyWord[] {
  if (!Array.isArray(input) || !input.length || input.length > 10000)
    throw new ValidationError('Provide between 1 and 10,000 words per import.');
  return input.map((raw, index) => {
    if (!raw || typeof raw !== 'object')
      throw new ValidationError(`Word ${index + 1} must be an object.`);
    const updates = validateUpdates(raw);
    const word = {
      ...updates,
      dutch: text(raw.dutch, `Word ${index + 1}: Dutch`, 255, true),
      english: text(raw.english, `Word ${index + 1}: English`, 255, true),
    };
    return {
      ...word,
      id: raw.id ? text(raw.id, 'ID', 255, true) : crypto.randomUUID(),
      pos: word.pos || '',
      level: word.level || 'A1-A2',
      progress: word.progress || 'new',
      categories: word.categories || [],
      functions: word.functions || [],
      contexts: word.contexts || [],
      createdAt: validDate(raw.createdAt),
      lastReviewed: validDate(raw.lastReviewed),
      nextReview: validDate(raw.nextReview),
      reviewCount: validInteger(raw.reviewCount),
      intervalDays: validInteger(raw.intervalDays),
    };
  });
}

function validDate(value: unknown): string | undefined {
  if (value == null || value === '') return undefined;
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value)))
    throw new ValidationError('Invalid review or creation date.');
  return new Date(value).toISOString();
}
function validInteger(value: unknown): number {
  if (value == null) return 0;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 1000000)
    throw new ValidationError('Invalid review interval or count.');
  return value;
}
