import 'dotenv/config';
import pool from '../lib/db';
import { vocabularyRepository } from '../lib/repository';

async function main() {
  const words = await vocabularyRepository.all();
  const missing = (test: (w: (typeof words)[number]) => boolean) =>
    words.filter(test).map((w) => w.dutch);
  console.log(
    JSON.stringify(
      {
        total: words.length,
        missingTranslations: missing((w) => !w.english.trim()),
        missingExamples: missing((w) => !w.example?.nl || !w.example?.en),
        missingCategories: missing((w) => !w.categories.length),
        missingPOS: missing((w) => !w.pos),
        levels: words.reduce<Record<string, number>>(
          (acc, w) => ({ ...acc, [w.level]: (acc[w.level] || 0) + 1 }),
          {},
        ),
        possibleArticlePairs: words
          .filter(
            (w) =>
              /^(de|het) /i.test(w.dutch) &&
              words.some(
                (other) =>
                  other.dutch.toLowerCase() === w.dutch.replace(/^(de|het) /i, '').toLowerCase(),
              ),
          )
          .map((w) => w.dutch),
      },
      null,
      2,
    ),
  );
}
main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
