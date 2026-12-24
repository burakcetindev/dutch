'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, ArrowRight, Eye, Check, X } from 'lucide-react';
import { AnswerResult, Grade, StudySession } from '@/types/learning';
import { playRecording, stopPronunciation } from '@/src/features/pronunciation/playback';
import { PronunciationMenu } from '@/src/features/pronunciation/PronunciationMenu';
import { SentenceTiles } from './SentenceTiles';
import { TranslationReveal } from './TranslationReveal';
import { Celebration } from './Celebration';
import { levelLabel } from '@/lib/learning/labels';
const titles = {
  recall: 'LET YOUR MEMORY DO ITS THING',
  typing: 'HOW DO YOU SAY THIS IN DUTCH?',
  choice: 'FIND THE DUTCH WORD',
  meaning: 'FIND THE ENGLISH MEANING',
  order: 'BUILD THE DUTCH SENTENCE',
  article: 'EVERY NOUN HAS A LITTLE COMPANION',
  listening: 'LISTEN, THEN WRITE IT IN DUTCH',
  cloze: 'ONE LITTLE WORD IS MISSING',
};
export function Challenge({
  session,
  feedback,
  busy,
  error,
  onAnswer,
  onReveal,
  onNext,
  onRefresh,
  autoPlay,
}: {
  session: StudySession;
  feedback: AnswerResult | null;
  busy: boolean;
  error: string;
  onAnswer: (answer: string, grade?: Grade) => void;
  onReveal: () => void;
  onNext: () => void;
  onRefresh: () => void;
  autoPlay: boolean;
}) {
  const question = session.question!;
  const audioOwner = useRef(Symbol('listening'));
  const dutchPrompt =
    ['article', 'meaning'].includes(question.kind) ||
    (question.kind === 'recall' && session.options.direction === 'nl-en');
  const [answer, setAnswer] = useState('');
  const [audioError, setAudioError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    (input.current || card.current)?.focus();
    const owner = audioOwner.current;
    return () => stopPronunciation(owner);
  }, []);
  const play = useCallback(async () => {
    if (!question.audio) return;
    setAudioError('');
    try {
      await playRecording(question.audio, audioOwner.current);
    } catch {
      setAudioError(
        'The recording is unavailable right now. You can refresh or end this session and choose another mode.',
      );
    }
  }, [question.audio]);
  useEffect(() => {
    if (autoPlay && question.kind === 'listening' && question.audio) void play();
  }, [session.position, autoPlay, question.kind, question.audio, play]);
  const typed = ['typing', 'listening', 'cloze'].includes(question.kind);
  return (
    <>
      <section
        ref={card}
        tabIndex={-1}
        aria-label="Current learning challenge"
        className={`challenge-card ${feedback ? (feedback.correct ? 'is-correct' : 'is-incorrect') : ''}`}
      >
        <div className="challenge-eyebrow">
          <span className="eyebrow">{titles[question.kind]}</span>
          <span className="level-badge">{levelLabel(question.level)}</span>
        </div>
        {question.kind === 'listening' ? (
          <div className="listen-prompt">
            <button
              className="listen-button"
              onClick={() => void play()}
              aria-label="Play Dutch pronunciation"
            >
              <Volume2 size={37} />
              <span>Listen to the word</span>
            </button>
            <small>Recording from Wikimedia Commons · loads when played</small>
          </div>
        ) : (
          <>
            <h2 lang={dutchPrompt ? 'nl' : 'en'}>{question.prompt}</h2>
            {dutchPrompt && !feedback && !question.answer && (
              <PronunciationMenu key="prompt-voice" word={question.prompt} />
            )}
            {question.kind === 'cloze' && (
              <p className="cloze-sentence" lang="nl">
                {question.sentence}
              </p>
            )}
          </>
        )}
        {!feedback && question.kind === 'recall' && !question.answer && (
          <div className="recall-prompt">
            <p>Think of the answer before taking a peek.</p>
            <button className="button primary" onClick={onReveal} disabled={busy}>
              <Eye size={18} />
              Reveal answer
            </button>
          </div>
        )}
        {!feedback && question.kind === 'recall' && question.answer && (
          <div className="recall-answer">
            {!question.pair && <h3>{question.answer}</h3>}
            <TranslationReveal
              pair={question.pair}
              example={question.example}
              answerLanguage={session.options.direction === 'nl-en' ? 'en' : 'nl'}
            />
            <p className="muted">How did that feel?</p>
            <div className="rating-buttons">
              {(['again', 'hard', 'good', 'easy'] as Grade[]).map((grade, index) => (
                <button key={grade} disabled={busy} onClick={() => onAnswer('', grade)}>
                  <span>
                    {index + 1} ·{' '}
                    {grade === 'good' ? 'Got it' : grade.charAt(0).toUpperCase() + grade.slice(1)}
                  </span>
                  <small>{question.intervals?.[grade]}</small>
                </button>
              ))}
            </div>
          </div>
        )}
        {!feedback && typed && (
          <form
            className="answer-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (answer.trim()) onAnswer(answer);
            }}
          >
            <label htmlFor="challenge-answer">
              {question.kind === 'cloze' ? 'Missing Dutch word' : 'Your Dutch answer'}
            </label>
            <input
              ref={input}
              id="challenge-answer"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={answer}
              maxLength={512}
              disabled={busy || !!error}
              placeholder={
                question.kind === 'typing'
                  ? 'Include de or het for nouns…'
                  : 'Write the word you remember…'
              }
              onChange={(event) => setAnswer(event.target.value)}
              required
            />
            <button className="button primary" disabled={busy || !answer.trim() || !!error}>
              Check answer
              <ArrowRight size={17} />
            </button>
            <small>
              {question.kind === 'typing'
                ? 'Articles and Dutch accents count. No speed pressure.'
                : 'Take your time. Every attempt is useful.'}
            </small>
          </form>
        )}
        {!feedback && question.tiles && (
          <SentenceTiles tiles={question.tiles} disabled={busy || !!error} onAnswer={onAnswer} />
        )}
        {!feedback && question.choices && (
          <div className={`choice-grid ${question.kind === 'article' ? 'article-choices' : ''}`}>
            {question.choices.map((choice, index) => (
              <button key={choice} disabled={busy || !!error} onClick={() => onAnswer(choice)}>
                <span>{String.fromCharCode(65 + index)}</span>
                <strong lang={question.kind === 'meaning' ? 'en' : 'nl'}>{choice}</strong>
              </button>
            ))}
          </div>
        )}
        {feedback?.correct && (
          <Celebration key={feedback.requestId} burst={feedback.session.combo >= 3} />
        )}
        {feedback && (
          <div className="answer-feedback" role="status">
            <span className="feedback-icon">
              {feedback.correct ? <Check size={28} /> : <X size={28} />}
            </span>
            <div>
              <strong>{feedback.correct ? 'You’ve got it!' : 'A useful one to remember.'}</strong>
              <p>{feedback.explanation}</p>
              <span
                className="correct-answer"
                lang={
                  question.kind === 'meaning' ||
                  (question.kind === 'recall' && session.options.direction === 'nl-en')
                    ? 'en'
                    : 'nl'
                }
              >
                {feedback.expected}
              </span>
            </div>
            <span className="xp-earned">+{feedback.xp} XP</span>
          </div>
        )}
        {feedback && (
          <TranslationReveal
            pair={feedback.pair}
            example={feedback.example}
            situation={feedback.situation}
            cue={feedback.cue}
            contrast={feedback.contrast}
          />
        )}
        {feedback && (
          <button className="button primary next-challenge" onClick={onNext}>
            {feedback.session.status === 'complete' ? 'See your results' : 'Next challenge'}
            <ArrowRight size={18} />
          </button>
        )}
        {audioError && (
          <p className="field-error" role="alert">
            {audioError}
          </p>
        )}
        {busy && (
          <p className="saving-indicator" role="status">
            Saving your progress…
          </p>
        )}
      </section>
      {error && (
        <div className="message error" role="alert">
          <span>{error}</span>
          <button onClick={onRefresh}>Resume latest saved challenge</button>
        </div>
      )}
    </>
  );
}
