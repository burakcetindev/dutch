'use client';
import Link from 'next/link';
import { BookCheck, ArrowRight } from 'lucide-react';
import { VocabularyWord } from '@/types/vocabulary';
import { useRemote } from '@/src/hooks/useRemote';
import { useVocabulary } from '../VocabularyProvider';
import { wordLabel } from '@/lib/learning/labels';
export function LearnedShelf() {
  const { revision } = useVocabulary();
  const { data } = useRemote<{ vocabulary: VocabularyWord[]; total: number }>(
    '/api/vocabulary-db?paged=1&learned=true&sort=recent&pageSize=8',
    revision,
  );
  return (
    <section className="panel learned-shelf">
      <div className="section-heading">
        <div>
          <span className="eyebrow">YOUR GROWING WORD COLLECTION</span>
          <h2>Words you’ve recalled correctly</h2>
          <p>Revisit a word, see its example, and give it another little practice.</p>
        </div>
        <BookCheck size={25} />
      </div>
      {data?.total ? (
        <>
          <div className="learned-word-cloud">
            {data.vocabulary.map((word) => (
              <Link key={word.id} href={`/vocabulary?search=${encodeURIComponent(word.dutch)}`}>
                <strong lang="nl">{wordLabel(word)}</strong>
                <small>{word.english}</small>
              </Link>
            ))}
          </div>
          <Link className="text-link" href="/vocabulary?learned=true">
            Explore all {data.total} recalled words <ArrowRight size={16} />
          </Link>
        </>
      ) : (
        <div className="learned-empty">
          <BookCheck size={32} />
          <p>
            Your first remembered words will live here. They’re saved in your local database after
            each correct answer.
          </p>
          <Link className="button secondary" href="/practice">
            Begin your collection
          </Link>
        </div>
      )}
    </section>
  );
}
