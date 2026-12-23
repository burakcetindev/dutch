import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

export default function AboutPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MADE FOR SMALL, STEADY STEPS</span>
          <h1>
            A little more Dutch, every day<span className="accent">.</span>
          </h1>
          <p>A personal vocabulary notebook, built by Burak Cetin.</p>
        </div>
      </div>
      <article className="panel prose-panel">
        <h2>Learn words you can actually use.</h2>
        <p>
          Collect useful words, notice them in sentences, and practise remembering them before you
          look at the answer. Short, spaced sessions help you revisit a word over time.
        </p>
        <h2>Your words stay yours.</h2>
        <p>
          Words, notes, examples, progress, and review schedules live in this app’s PostgreSQL
          database. Each successful edit saves immediately. The overview lets you download your
          collection or create a recovery backup. Backups keep earlier snapshots; JSON includes the
          complete learning data.
        </p>
        <p>
          This is a personal app with one shared collection. Run it on your own computer. It does
          not provide accounts or isolate multiple learners.
        </p>
        <h2>Vocabulary & sources</h2>
        <p>
          Your existing collection is preserved. The additional starter pack contains selected
          everyday vocabulary, original English glosses and bilingual examples, and noun articles
          where relevant. Its Dutch headwords are checked against the public{' '}
          <a
            href="https://github.com/OpenTaal/opentaal-wordlist"
            target="_blank"
            rel="noopener noreferrer"
          >
            OpenTaal word list <ArrowUpRight size={14} />
          </a>
          , by Stichting OpenTaal. The list is used under its BSD license; the source revision and
          full license are included with the project.
        </p>
        <p>
          The starter pack is a learning aid, not a comprehensive dictionary. CEFR labels are
          approximate editorial groupings rather than certified word levels. Words can have other
          meanings and grammatical forms; adjust examples and notes as you learn.
        </p>
        <h2>Pronunciation & review</h2>
        <p>
          Listen buttons use your browser’s speech engine with Dutch selected. Voice availability
          and quality depend on your device. Links to YouGlish open an external site for
          pronunciation in context.
        </p>
        <p>
          “Again” schedules a review after 10 minutes. “Got it” starts at a day and doubles the
          interval; “Easy” starts at four days and triples it. Intervals are capped at a year. After
          an interval reaches seven days, a word is marked mastered; it still returns for review.
          Manual progress changes make a word ready to review again.
        </p>
        <Link className="button primary" href="/practice">
          Make a little progress <ArrowUpRight size={16} />
        </Link>
      </article>
    </>
  );
}
