# Dutch — a little, every day

A personal Dutch vocabulary notebook with contextual examples, active recall,
spaced reviews, and a PostgreSQL collection that stays yours.

![Learning overview](docs/images/overview.png)

## Start the app

Install Docker Desktop, then:

```sh
git clone https://github.com/burakcetindev/dutch.git
cd dutch
./scripts/start.sh
```

Open [localhost:3000](http://localhost:3000). The script builds changed code,
starts PostgreSQL, runs transactional migrations, and waits for healthy services.
The existing database volume is preserved. `first-run.sh` and
`build-and-start.sh` use the same startup path.

On an empty collection, select **Add starter vocabulary** on the overview.
The 165-entry pack covers everyday topics and includes bilingual examples,
noun article annotations, and approximate learning bands. You can also import
CSV, JSON, or Excel `.xlsx` files. Existing entries are enriched without resetting
your progress or replacing personal translations and notes.

## Learning flow

- **Overview:** see progress, explore topics, add/import words, and export or back up.
- **Word library:** search Dutch, English, or examples; filter by topic, level,
  progress, or function. Filters and page numbers are kept in the URL.
- **Practice:** try to remember the answer before revealing it, then choose
  Again, Got it, or Easy. Sessions prioritize due reviews and introduce at most
  five new words, with twenty words maximum per session.
- **Details:** keep your own practice sentences, notes, grammar, and examples.
  Every successful edit saves immediately. Failed saves remain visible as errors.

Again returns a word in ten minutes. Got it starts at one day and doubles the
interval; Easy starts at four days and triples it. Intervals stop at 365 days.
An interval of at least seven days marks a word mastered; mastered words still
return for review. Manual progress changes make non-new words due again.
Keyboard shortcuts during a session: Space reveals; 1, 2, and 3 select a rating
when focus is outside interactive controls.

## Data and recovery

PostgreSQL is the authoritative store. Navigation shares one in-memory collection;
browser storage holds only the appearance preference, not your learning data.
The Docker volume is named `dutch-vocab_postgres_data`.

**Create recovery backup** writes full JSON and CSV snapshots to the host `input/`
folder and a second Docker backup volume. Writes publish through temporary files
and atomic renames. Previous snapshots are retained. Empty collections can also
be backed up. Manage old snapshots yourself when storage becomes limited.

JSON is recommended for recovery. Both exports include IDs, notes, grammar,
contexts, practice sentences, and learning dates. CSV lists use JSON cells so
commas and quotes survive a round trip. Legacy comma-separated list columns are
also accepted. Legacy `.xls` workbooks must first be saved as `.xlsx`.
Imports reject malformed rows before writing and commit a whole batch atomically.
Maximum import: 10 MB and 10,000 words.

```sh
npm run db:import -- input/your-backup.json
npm run db:seed
npm run db:audit
```

Imports merge into the existing collection; they do not erase it. Review history
is restored when importing into an empty database. A full disaster-recovery backup
of the database, including review event IDs, can be made with `pg_dump`:

```sh
docker exec dutch-vocab-postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > dutch.dump
```

Never run `docker compose down -v` on a collection you want to keep.

## Configuration

Copy `.env.example` to `.env` for local development. Docker startup creates it if
missing and does not replace existing settings.

| Variable            | Purpose                                 | Default                  |
| ------------------- | --------------------------------------- | ------------------------ |
| `POSTGRES_USER`     | Docker database role                    | `dutch_user`             |
| `POSTGRES_PASSWORD` | Docker database password                | local example value      |
| `POSTGRES_DB`       | Docker database name                    | `dutch_vocabulary`       |
| `POSTGRES_PORT`     | Host database port                      | `5432`                   |
| `APP_PORT`          | Host application port                   | `3000`                   |
| `DATABASE_URL`      | Connection for local Node commands      | see `.env.example`       |
| `APP_ORIGIN`        | Canonical browser origin behind a proxy | inferred from request    |
| `BACKUP_DIR`        | First recovery directory                | `./input` locally        |
| `BACKUP_MIRROR_DIR` | Optional second recovery directory      | Docker volume in Compose |

Both Docker ports bind to `127.0.0.1`. This app has a single shared collection and
no accounts: keep it local, or add authentication at a trusted proxy before any
remote deployment. Cross-site writes are rejected. No email transport is
configured; the obsolete contact endpoint returns an honest 501 response.

If another PostgreSQL server already uses port 5432, set `POSTGRES_PORT` to a free
port and update the port in local `DATABASE_URL` too. Next.js also reads
`.env.local`; if that file exists, keep its database URL consistent with `.env`.
The startup script runs containers as your host UID/GID so backup files are writable.

## Local development

Node.js 22+ and PostgreSQL 16+ are required; CI and Docker use Node.js 24.

```sh
npm ci
npm run migrate
npm run dev
```

Set `DATABASE_URL` first. Migrations work on a fresh database and an existing
installation. A case/whitespace duplicate in legacy data stops migration rather
than deleting or guessing which personal entry to keep.

## Checks

```sh
npm run lint
npm run typecheck
npm test                    # pure logic + filesystem tests
npx playwright install chromium
./scripts/test.sh           # disposable PostgreSQL + integration + browser checks
npm run build
npm audit
```

The full test script creates and removes its own PostgreSQL container on a random
host port. It never uses the personal database. Browser tests check CRUD, failed
saves, import formats, filters, navigation, active recall, desktop/mobile layouts,
and automated WCAG accessibility checks. GitHub Actions runs the same checks.
`npm run test:coverage` measures the data, validation, backup, filtering and review
modules. An explicit `TEST_DATABASE_URL` is needed to run repository tests outside
the test script; the database must be named `dutch_test`.

## Architecture

```text
app/                         Routes, learning screens, thin HTTP handlers
src/components/              Shared collection, theme, shell, word cards/dialogs
lib/                         Validation, repository, scheduling, import/export, backups
migrations/                  Ordered, versioned schema changes
infra/                       Compose, Dockerfile, initial schema
public/data/                 Offline starter vocabulary and source license
scripts/                     Startup, migrations, safe import, data audit, test runner
e2e/                         Browser and HTTP end-to-end checks
__tests__/                   Logic, filesystem, and PostgreSQL integration checks
```

Read [architecture](docs/ARCHITECTURE.md), [data flow](docs/DATA-FLOW.md),
[review findings and tradeoffs](docs/REVIEW.md), and
[vocabulary provenance](data/sources/README.md).

Created by Burak Cetin. Selected Dutch headwords are from Stichting OpenTaal under
its BSD license; see the [full attribution](data/sources/README.md).
