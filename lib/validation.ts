import { importCardState } from './learning/card-state';
import { CEFRLevel, VocabularyWord } from '@/types/vocabulary';

import { ValidationError } from './errors';
export { ValidationError } from './errors';
export const levels: CEFRLevel[] = [
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
  'A1-A2',
  'B1-B2',
  'C1-C2',
  'unassessed',
];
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
        key === 'notes' ? 10000 : key === 'pos' ? 100 : key === 'english' ? 512 : 255,
        key === 'dutch' || key === 'english',
      );
  }
  for (const key of ['categories', 'functions', 'contexts', 'practice', 'meanings'] as const) {
    if (key in raw) result[key] = stringList(raw[key], key);
  }
  if ('article' in raw) {
    if (raw.article != null && !['de', 'het', 'de/het'].includes(raw.article as string))
      throw new ValidationError('Article must be de, het, or de/het.');
    result.article = raw.article || undefined;
  }
  for (const key of ['starred', 'suspended']) {
    if (key in raw) {
      if (typeof raw[key] !== 'boolean') throw new ValidationError(`${key} must be a boolean.`);
      result[key] = raw[key];
    }
  }
  if ('usage' in raw && raw.usage != null) {
    const usage = raw.usage as Record<string, any>;
    if (!['A1', 'A2', 'B1', 'B2'].includes(usage.level))
      throw new ValidationError('Invalid lesson level.');
    if (
      usage.edition !== undefined &&
      (!Number.isInteger(usage.edition) || usage.edition < 1 || usage.edition > 10000)
    )
      throw new ValidationError('Invalid lesson edition.');
    result.usage = {
      ...(usage.edition !== undefined ? { edition: usage.edition } : {}),
      ...(usage.personalExample
        ? {
            personalExample: {
              nl: text(usage.personalExample.nl, 'Personal Dutch example', 10000),
              en: text(usage.personalExample.en, 'Personal English example', 10000),
            },
          }
        : {}),
      level: usage.level,
      meaning: text(usage.meaning, 'Lesson meaning', 512, true),
      situation: text(usage.situation, 'Situation', 120, true),
      example: {
        nl: text(usage.example?.nl, 'Dutch situation', 600, true),
        en: text(usage.example?.en, 'English situation', 600, true),
      },
      cue: text(usage.cue, 'Memory cue', 500, true),
    };
  }
  if ('audio' in raw && raw.audio != null) {
    const audio = raw.audio as Record<string, unknown>;
    if (
      typeof audio.url !== 'string' ||
      !(
        /^\/audio\/pronunciation-\d{4}\.ogg$/.test(audio.url) ||
        /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/.+\.ogg$/.test(audio.url)
      )
    )
      throw new ValidationError(
        'Audio must reference a bundled or Wikimedia Commons Ogg recording.',
      );
    const sourceUrl = text(audio.sourceUrl, 'Audio source', 1000, true);
    if (!sourceUrl.startsWith('https://commons.wikimedia.org/'))
      throw new ValidationError('Pronunciation source must be Wikimedia Commons.');
    result.audio = {
      url: audio.url,
      sourceUrl,
      license: text(audio.license, 'Audio license', 100, true),
      attribution: text(audio.attribution, 'Audio attribution', 500, true),
    };
  }
  if ('forms' in raw && raw.forms != null) {
    if (typeof raw.forms !== 'object' || Array.isArray(raw.forms))
      throw new ValidationError('Forms must be an object.');
    const forms = raw.forms as Record<string, unknown>;
    result.forms = Object.fromEntries(
      ['plural', 'pastParticiple', 'ipa']
        .filter((key) => forms[key] !== undefined)
        .map((key) => [key, text(forms[key], key, 200)]),
    );
  }
  if ('source' in raw && raw.source != null) {
    const source = raw.source as Record<string, unknown>;
    const url = text(source.url, 'Source URL', 1000, true);
    try {
      if (new URL(url).protocol !== 'https:') throw new Error();
    } catch {
      throw new ValidationError('Source URL must use HTTPS.');
    }
    result.source = {
      id: text(source.id, 'Source ID', 100, true),
      url,
      license: text(source.license, 'License', 100, true),
      attribution: text(source.attribution, 'Attribution', 500, true),
    };
  }
  if ('frequencyRank' in raw && raw.frequencyRank != null) {
    if (
      typeof raw.frequencyRank !== 'number' ||
      !Number.isInteger(raw.frequencyRank) ||
      raw.frequencyRank < 1 ||
      raw.frequencyRank > 1000000
    )
      throw new ValidationError('Invalid frequency rank.');
    result.frequencyRank = raw.frequencyRank;
  }
  if ('packId' in raw) result.packId = text(raw.packId, 'Pack ID', 100) || undefined;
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
      english: text(raw.english, `Word ${index + 1}: English`, 512, true),
    };
    return {
      ...word,
      id: raw.id ? text(raw.id, 'ID', 255, true) : crypto.randomUUID(),
      pos: word.pos || '',
      level: word.level || 'unassessed',
      progress: word.progress || 'new',
      categories: word.categories || [],
      functions: word.functions || [],
      contexts: word.contexts || [],
      createdAt: validDate(raw.createdAt),
      lastReviewed: validDate(raw.lastReviewed),
      nextReview: validDate(raw.nextReview),
      fsrsCard: importCardState(raw.fsrsCard),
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
