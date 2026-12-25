# Woord — your Dutch adventure

**Version 0.1.3** · [Release notes](docs/RELEASE-0.1.3.md) · [Developer guide](docs/README.md)

A private Dutch vocabulary app with playful challenges, spaced repetition, and a
PostgreSQL database you control. No account or subscription required.

![Woord adventure dashboard](docs/images/overview.png)

## Run locally

Start Docker Desktop, then:

```sh
git clone https://github.com/burakcetindev/woord.git
cd woord
./scripts/start.sh
```

Open **[localhost:3000](http://localhost:3000)**. Startup builds the app, applies
transactional migrations, installs the bundled vocabulary packs, and waits for
healthy services. Existing words and learning history are preserved. Later starts
reuse the database volume and skip packs whose version is already installed.
`first-run.sh` and `build-and-start.sh` use this same startup path.

## Find your rhythm

- **Adventure:** your daily goal, streak, XP level, weekly activity and topic quests.
- **Play & learn:** mixed quests, Dutch and English choices, typing, de/het, memory cards,
  sentence gaps, sentence tiles, and recorded listening. Sessions resume after refresh or navigation.
- **Word library:** fast server-side search, 24-card pages, filters, favorites and
  paused words. Edit meanings, examples, noun articles, plurals, notes and sentences.
- **Discover:** inspect sources and install public vocabulary packs without
  replacing personal translations, notes, or progress.
- **Your progress:** word history with recall confidence, accuracy, XP, streaks and twelve badges.
- **Settings:** daily goals, new-word limits, timezone, imports and complete recovery.

![Practice modes](docs/images/practice.png)

More dark mode views: [answer feedback](docs/images/dark.png), [word history](docs/images/progress.png), [A1–B2 passport](docs/images/passport.png), [word library](docs/images/library.png), [packs](docs/images/discover.png), and [compact layout](docs/images/mobile.png).

Due reviews come first, followed by new words up to your daily limit. FSRS-6
schedules reviews with a 90% retention target, short learning/relearning steps,
and a maximum interval of 365 days. Recall offers Again, Hard, Got it and Easy;
other modes check answers on the server. Dutch accents and known noun articles
matter. Listening and sentence gaps grade the actual word, without an extra article.

Free practice prefers words outside your two most recent sessions with answers.
Scheduled practice serves due reviews first, then mixes the types and topics of
new words within your daily allowance. Session results show distinct words,
word types, and recent repeats, including repeats that were due for review.

Mixed decks spread out exercise formats and try a different format the next time you see a word.
Build sentences from Dutch tiles or match a Dutch prompt to its English meaning.
Answer feedback highlights the Dutch and English pair and shows it in context.
Free practice preserves review dates. Session results offer a round for missed words.
XP rewards the best effort for each word per local day, so repeated practice
helps memory without farming points. A daily goal counts different words attempted.
A mature schedule can earn the “Mastered” label; it does not certify fluency.

## More ways to make words stick

The **A1–B2 passport** opens practical chapters, shows how many words you have
practised, and links directly into a lesson. Daily missions, a daily-goal stamp,
saved answer combos and short celebrations make progress visible. The progress
page shows recent answers for each word and how many different days you recalled it.

The library starts with recommended real-life lessons. Each situation card has a
Dutch sentence, its English translation, a memory cue, and **Try from memory**.
Use **Practise this word** for a focused round. Editing an example saves your own
version, which takes priority over supplied lesson examples and survives content
updates. Personal meanings, notes, labels and review history remain intact.

Navigation uses React view transitions where supported, with small card, button,
favorite and reveal animations. Reduced-motion preferences disable decoration.

## Vocabulary and pronunciation

Three offline packs ship with the app; overlapping lemmas merge:

| Pack            | Content                                                                                                                                       | Learning labels                                                            |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| First steps     | 165 entries with bilingual examples and everyday topics                                                                                       | Approximate editorial CEFR groupings                                       |
| Everyday Dutch  | 4,000 frequency-selected Wiktionary lemmas; 2,285 noun articles; 1,090 bilingual examples; alternate meanings, plurals and IPA where supplied | Unassessed CEFR; separate corpus frequency bands                           |
| Real-life Dutch | 313 situation cards, including 160 newly written bilingual everyday situations and memory cues                                                | Approximate A1, A2, B1 and B2 lesson levels, separate from personal labels |

Dictionary content comes from English Wiktionary through Kaikki/Wiktextract
under **CC BY-SA 4.0**. Frequency ordering uses University of Leipzig corpus data
distributed by Leukeleu under **CC BY 4.0**. Starter headwords were checked against
OpenTaal under its BSD license. Definitions and examples link to their sources.
Missing examples and unknown genders remain empty; levels are not guessed.
The catalogue is a learning aid and still benefits from native-speaker review.

Open **Pronunciation** on a word card or after an exercise to hear the Dutch word
or the complete Dutch example. On screens that only show a word, the menu offers
word playback. Use the voice selector when your browser exposes multiple
installed Dutch voices. To enable offline speech, download a Dutch voice in your
device’s speech settings and reopen the page. Woord uses only voices the browser
reports as local.

Woord also includes 184 attributed human recordings, four of which are bundled
for offline use. The other recordings load from Wikimedia Commons when you
choose **Online recording** or play a dedicated listening challenge.
Automatic playback in dedicated listening challenges is optional in Settings.

Use **Watch real Dutch** after an answer or on a vocabulary card to see
[YouGlish word examples](https://youglish.com/api/doc/widget) or
[Easy Dutch conversations](https://www.easy-languages.org/easy-dutch) in the same tab.
Nothing contacts a video provider before you open the dialog.

See [source revisions, adaptations and licenses](data/sources/README.md).

## Data, privacy and recovery

PostgreSQL is the source of truth. The browser loads a small overview and bounded
word pages; it does not download the full dictionary on every navigation.
Browser storage holds only the appearance preference. The database volume is
`woord_postgres_data` on new installs. Upgrading with `./scripts/start.sh`
reuses the existing PostgreSQL and backup volumes, including any legacy volume,
user, or database names. Keep the existing `.env` when upgrading.

In Settings:

- **Import vocabulary** merges CSV, JSON, or Excel `.xlsx` files, preserving existing
  personal translations and learning progress. Maximum: 10 MB / 10,000 words.
- **Download complete recovery file** includes words, notes, grammar, full FSRS
  state, settings, sessions, review events, XP, rewards, badges and installed packs.
- **Create recovery backup** publishes dated JSON and CSV snapshots to host `input/`
  and the Docker mirror volume. Earlier snapshots are retained.
- **Restore a complete recovery backup** previews a version 2 JSON file and requires
  typing `RESTORE`. It replaces the collection and history in one transaction.
  Download a current snapshot first. Ordinary imports never perform this replacement.

CSV exports quote fields, preserve lists as JSON cells, and defend against
spreadsheet formulas. CSV is a word-list export; use complete JSON for game recovery.
Excel reads the first worksheet; convert `.xls` to `.xlsx` first. Manage old backup
files yourself when storage becomes limited. A mirror failure is reported even
when a valid primary snapshot was written.

Personal imports, backups, environment files, and dumps are ignored by Git and
excluded from Docker builds. Demo screenshots use a separate database. A full
PostgreSQL backup is also available:

```sh
# This output stays in the ignored private input directory.
docker compose --env-file .env -f infra/docker-compose.yml exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > input/manual-backup.dump
```

**Do not run `docker compose down -v` on data you want to keep.**

## Configuration and development

Docker startup creates `.env` from `.env.example` only when missing. Existing
configuration stays intact. Both ports bind to `127.0.0.1`. This is a personal app
with one shared learner profile, intended to run on your own computer.

| Variable                                            | Purpose                                              | Default                                 |
| --------------------------------------------------- | ---------------------------------------------------- | --------------------------------------- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Docker database credentials                          | Local example values                    |
| `POSTGRES_PORT`                                     | Host database port                                   | `5432`                                  |
| `APP_PORT`                                          | Host application port                                | `3000`                                  |
| `DATABASE_URL`                                      | Connection for local Node commands                   | See `.env.example`                      |
| `APP_ORIGIN`                                        | Explicit canonical origin for an authenticated proxy | Loopback hosts only                     |
| `BACKUP_DIR`                                        | First backup directory                               | `./input` locally; host mount in Docker |
| `BACKUP_MIRROR_DIR`                                 | Optional second backup directory                     | Named volume in Docker                  |
| `AUTO_INSTALL_CATALOG`                              | Install pinned packs after migrations                | Enabled by Compose                      |

If another PostgreSQL server uses 5432, select a free `POSTGRES_PORT` and update
local `DATABASE_URL` to match. Next.js also reads `.env.local`; keep its URL
consistent. Docker connects to its database internally, independent of the host port.
The startup script runs the app as your host UID/GID so backup files are writable.
Do not expose a shared profile remotely without an authenticated trusted proxy.
Trusted-host, origin, body-size and field checks protect the local API; they do
not provide multi-user authorization.

For local development, use **Node.js 24+**, PostgreSQL 16+, and a configured
`DATABASE_URL`:

```sh
npm ci
npm run migrate
npm run db:catalog
npm run dev
```

Other commands: `npm run db:import -- input/words.json`, `npm run db:seed`
(starter only), and `npm run db:audit`.

## Checks and CI

```sh
npx playwright install chromium firefox webkit
./scripts/test.sh
npm run build
npm audit --omit=dev
```

The full script creates a disposable PostgreSQL container on a random host port;
it never uses the personal database. It runs privacy and module-size checks,
ESLint, TypeScript, 63 unit/database tests, and 84 browser/HTTP cases across
Chromium, Firefox and WebKit. Tests cover
concurrent saves, stale versions, retries, FSRS, game rewards, recovery rollback,
imports, navigation, responsive geometry, reduced motion and automated WCAG checks.
The [functional audit](docs/FUNCTIONAL-AUDIT.md) records the tested workflows and
layout matrix. To run one browser spec with the same isolated database, use
`./scripts/test.sh audit-data.spec.ts`. On macOS, the script gives Firefox a temporary
app-data directory so it never uses your normal browser profile.

All authored source modules must stay below 500 lines (`npm run check:structure`).

[GitHub Actions](https://github.com/burakcetindev/woord/actions) runs these checks,
the production build and dependency audit for pushes to `main` and pull requests.
It waits for real PostgreSQL TCP queries before migrating. Failures upload browser
traces and screenshots. `npm test` alone runs the non-database tests unless an
explicit isolated `TEST_DATABASE_URL` with database name `woord_test` is supplied.

Read [architecture](docs/ARCHITECTURE.md), [data flow](docs/DATA-FLOW.md),
[engineering review and verification](docs/REVIEW.md), or the
[completed work list](docs/archive/WORK_PLAN.md).
