import packageInfo from '@/package.json';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
export default function AboutPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">A LITTLE CURIOSITY GOES A LONG WAY</span>
          <h1>
            Your words. Your adventure<span className="accent">.</span>
          </h1>
          <p>A private learning space for making Dutch part of your day.</p>
        </div>
      </div>
      <article className="panel prose-panel">
        <h2>Small challenges, stronger memories.</h2>
        <p>
          Try typing, multiple choice, noun articles, sentence gaps, recorded listening, or honest
          self-rated recall. A mixed quest varies the challenge. Reviews use FSRS with a 90% target
          retention, short learning steps, and intervals capped at a year. This is a scheduling
          target, not a promise of recall.
        </p>
        <p>
          Due reviews come first, followed by new words up to your daily limit. Free practice keeps
          review dates unchanged. XP rewards your best effort for each word each day; daily goals
          count different words attempted. Streaks follow your chosen timezone. Progress and
          sessions save after every answer, so you can leave and return.
        </p>
        <h2>Understand your learning labels.</h2>
        <p>
          The starter pack has approximate editorial CEFR groupings. The larger public dictionary
          pack has no assigned CEFR level: its frequency bands describe corpus usage, rather than
          difficulty. Dictionary senses can be broader than the one you need; edit your translation
          and notes to fit your context. “Mastered” marks a mature review schedule, not certified
          fluency.
        </p>
        <small>Woord v{packageInfo.version}</small>
        <h2>Learn in real situations.</h2>
        <p>
          The real-life learning trail includes 313 practical cards across A1, A2, B1 and B2,
          including 160 newly written situations with English translations. Lesson levels are
          approximate editorial guides. They stay separate from your personal labels. Try a sentence
          from memory, save your own version, or jump into one-word practice.
        </p>
        <p>
          Daily missions, a daily-goal stamp, saved answer combos and short celebrations make your
          progress visible. The progress page links to words you have recalled correctly. Memory
          cues encourage recalling whole expressions and making your own sentences; review dates
          still follow spaced repetition.
        </p>
        <h2>Sources you can inspect.</h2>
        <p>
          Everyday Dutch contains 4,000 frequency-selected lemmas from{' '}
          <a href="https://kaikki.org/dictionary/Dutch/" target="_blank" rel="noopener noreferrer">
            English Wiktionary via Kaikki / Wiktextract
          </a>
          , adapted under CC BY-SA 4.0. Definitions, examples and inflections retain links to their
          original word pages. Examples are available for part of the catalogue; missing examples
          are left empty.
        </p>
        <p>
          Frequency ordering comes from the University of Leipzig / Leipzig Corpora Collection,
          distributed by{' '}
          <a
            href="https://github.com/leukeleu/dutch-words"
            target="_blank"
            rel="noopener noreferrer"
          >
            Leukeleu
          </a>{' '}
          under CC BY 4.0. Topic labels are editorial. First steps includes original bilingual
          examples and headwords checked against{' '}
          <a
            href="https://github.com/OpenTaal/opentaal-wordlist"
            target="_blank"
            rel="noopener noreferrer"
          >
            OpenTaal
          </a>{' '}
          under its BSD license. Source revisions and license texts ship with the project.
        </p>
        <p>
          Pronunciation uses installed Dutch device voices and existing human recordings from
          Wikimedia Commons. Each recording has its own source, creator and license in the word
          details. Some common recordings are bundled; others load online when played. Optional
          automatic playback in listening mode can be enabled in Settings.
        </p>
        <h2>Your learning stays local.</h2>
        <p>
          Words, personal notes, schedules, XP, badges and sessions live in your PostgreSQL
          database. This app has one shared learner profile. Docker exposes it only on your
          computer. Woord has no accounts, analytics, or external grading services.
        </p>
        <p>
          Settings lets you import words, download a complete recovery JSON, export a CSV, and
          create dated local backups. A full restore explicitly replaces the current collection and
          history. Import and pack installation preserve existing translations, notes and progress.
        </p>
        <Link className="button primary" href="/practice">
          Find your next little win <ArrowUpRight size={16} />
        </Link>
        <section>
          <h2>Video examples</h2>
          <p>
            Woord loads YouGlish or the Easy Dutch YouTube player when you open a video. YouGlish
            receives the Dutch search term. The providers handle playback under their own policies.
          </p>
          <p>
            <a className="text-link" href="https://www.youtube.com/t/terms">
              YouTube Terms of Service
            </a>
            {' · '}
            <a className="text-link" href="https://policies.google.com/privacy">
              Google Privacy Policy
            </a>
          </p>
        </section>
      </article>
    </>
  );
}
