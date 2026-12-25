import { VocabularyWord } from './vocabulary';
export type Grade = 'again' | 'hard' | 'good' | 'easy';
export const exerciseKinds = [
  'recall',
  'typing',
  'choice',
  'meaning',
  'article',
  'listening',
  'cloze',
  'order',
] as const;
export type ExerciseKind = (typeof exerciseKinds)[number];
export const studyModes = ['mixed', ...exerciseKinds] as const;
export type StudyMode = 'mixed' | ExerciseKind;
export interface LearnerSettings {
  dailyGoal: number;
  newPerDay: number;
  timezone: string;
  sound: boolean;
}
export interface StudyOptions {
  mode: StudyMode;
  size: number;
  direction: 'nl-en' | 'en-nl';
  category?: string;
  level?: string;
  cram?: boolean;
  ids?: string[];
  practical?: boolean;
  starred?: boolean;
}
export interface WordPair {
  audio?: VocabularyWord['audio'];
  dutch: string;
  english: string;
  dutchTerms?: string[];
  englishTerms?: string[];
}

export interface StudyWordMix {
  distinct: number;
  groups: { label: string; total: number }[];
  topics: number;
  recent?: number;
  recentDue?: number;
}

export interface StudyItem {
  word: VocabularyWord;
  selection?: { recent: boolean; review: boolean };
  kind: ExerciseKind;
  prompt: string;
  answer: string;
  choices?: string[];
  tiles?: string[];
  contrast?: WordPair[];
  sentence?: string;
}
export interface PublicQuestion {
  wordId: string;
  kind: ExerciseKind;
  prompt: string;
  choices?: string[];
  tiles?: string[];
  sentence?: string;
  level: string;
  pos: string;
  audio?: VocabularyWord['audio'];
  answer?: string;
  pair?: WordPair;
  example?: VocabularyWord['example'];
  intervals?: Record<Grade, string>;
}
export interface StudySession {
  id: string;
  mode: StudyMode;
  position: number;
  total: number;
  correct: number;
  xp: number;
  status: 'active' | 'complete' | 'abandoned';
  question?: PublicQuestion;
  missedIds: string[];
  wordMix?: StudyWordMix;
  combo: number;
  bestCombo: number;
  options: StudyOptions;
}
export interface AnswerResult {
  requestId: string;
  wordId: string;
  correct: boolean;
  expected: string;
  pair?: WordPair;
  contrast?: WordPair[];
  explanation: string;
  xp: number;
  example?: VocabularyWord['example'];
  situation?: string;
  cue?: string;
  nextReview?: string;
  scheduled: boolean;
  session: StudySession;
  newAchievements: string[];
}
export interface ActivityDay {
  articles?: number;
  day: string;
  words: number;
  reviews: number;
  correct: number;
  xp: number;
}
export interface GameSummary {
  newWordsRemaining?: number;
  settings: LearnerSettings;
  xp: number;
  level: number;
  levelXP: number;
  nextLevelXP: number;
  streak: number;
  bestStreak: number;
  today: ActivityDay;
  week: ActivityDay[];
  reviews: number;
  accuracy: number;
  learned: number;
  achievements: { key: string; earnedAt: string }[];
  activeSession?: { id: string; mode: string; position: number; total: number };
}

export interface CollectionSummary {
  total: number;
  new: number;
  learning: number;
  mastered: number;
  due: number;
  starred: number;
  suspended: number;
  articles: number;
  trail: { level: string; total: number; learning: number; mastered: number; reviewed: number }[];
  byCategory: Record<string, number>;
  byLevel: Record<string, number>;
  options: { categories: string[]; levels: string[]; functions: string[] };
}
export interface PracticeHistory {
  sessions: number;
  answers: number;
  distinct: number;
  groups: StudyWordMix['groups'];
  topics: number;
  repeats: number;
  dueRepeats?: number;
}

export interface LearningOverview {
  practiceHistory?: PracticeHistory;
  collection: CollectionSummary;
  game: GameSummary;
}

export interface WordHistoryEntry extends WordPair {
  id: string;
  attempts: number;
  correct: number;
  strongDays: number;
  lastResult: 'again' | 'hard' | 'good' | 'easy';
  lastPractised: string;
  recent: { day: string; exercise: ExerciseKind; rating: Grade }[];
}

export interface WordHistoryPage {
  words: WordHistoryEntry[];
  hasNext: boolean;
}
