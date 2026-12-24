# Architecture

```mermaid
flowchart LR
  Screens[Adventure / Library / Play / Progress / Settings] --> Queries[Bounded page and session hooks]
  Queries --> API[Thin Next.js HTTP handlers]
  API --> Validate[Trusted host / origin / bounded JSON / field validation]
  Validate --> Library[Library queries and repository]
  Validate --> Game[Session and reward services]
  Validate --> Archive[Complete snapshot and recovery]
  Game --> FSRS[FSRS-6 scheduler]
  Library --> DB[(PostgreSQL)]
  Game --> DB
  Archive --> DB
  Archive --> Files[Atomic host and mirror backups]
  Startup[Container startup] --> Migrate[Transactional migrations]
  Migrate --> Packs[Pinned offline content packs]
  Packs --> DB
```

## Boundaries

- `app/api`: HTTP input/output and status codes. SQL and learning rules stay in services.
- `lib/server/library.ts`: bounded search, filtering, stable sorting, pagination and aggregates.
- `lib/repository.ts`: complete row mapping, versioned edits, imports and compatibility reviews.
- `lib/server/study-deck.ts`: due and new word selection, filters, and mixed formats.
- `lib/server/study-sessions.ts`: persisted sessions, grading, position locks, scheduling and retries.
- `lib/server/word-history.ts`: paged review history and evidence of cross-day recall.
- `lib/server/game-progress.ts`: settings, local-day rewards, streaks and badge evaluation.
- `lib/learning`: pure labels, answer normalization, exercise construction and achievements;
  the server-only scheduler adapter owns the FSRS model.
- `lib/server/archive.ts`: consistent full snapshots and explicit atomic recovery.
- `lib/catalog`: pinned file manifests and idempotent, non-destructive pack installation.
- `src/hooks`: abortable fetches, bounded cache and debounced search.
- `src/components`: shared providers and the application shell.
- `src/features`: dashboard, practice, progress, vocabulary, settings and shared learning components.
- `src/styles`: semantic styles and responsive groups, each below 500 lines.

## Client state and performance

The shared provider loads only `/api/learning`, a small aggregate overview. The
library requests 24 words; the server caps page size at 48. A twelve-entry query
cache reuses confirmed data while refreshing. Changing a query aborts obsolete
requests. A small, bounded map immediately publishes server-confirmed edits before
unlocking another action; this prevents a rapid second edit from using a stale
version while a page refresh is still pending. Server responses remain authoritative.

Search input updates synchronously. Query-only native history updates preserve
filters and browser navigation without interrupting typing. Filtering and paging
happen in PostgreSQL. Excel parsing loads on demand. Fonts and decorative SVGs are
local; animations use transforms and opacity and honor reduced-motion preferences.

## Transactions and concurrency

The pool is shared across development hot reloads, with connection and statement
timeouts. SQL values are parameterized. A normalized unique Dutch index closes
insert races; imports validate the whole batch and take an advisory transaction
lock before merging. Existing translations, notes, levels, schedules and practice
sentences are preserved. Edits carry the observed update timestamp and return 409
if another writer changed the word.

Game mutations lock the learner settings row, session and word in a consistent
order. One active session is allowed. A bounded deck snapshot survives refreshes
and changes in other tabs. Each answer has a unique request ID; event insertion,
position advance, FSRS state, reward and achievement updates commit together.
A duplicate request returns the saved result without granting XP or reviewing twice.
An outdated position returns 409 and the interface offers the latest saved challenge.

Rewards are capped per normalized word and local day, including after delete and
reimport. Free practice varies its selection and never changes review dates.
Scheduled practice prioritizes due words and introduces only the remaining daily
allowance. Paused words are excluded. Deleting a word retains activity through
nullable event references. Word edits during a session prevent stale content from
changing its schedule. Both the current game API and legacy review API use FSRS.

## Persistence and recovery

Migrations run under a PostgreSQL advisory lock and are recorded transactionally.
Docker then installs pinned packs once per version. Installation merges content
inside one transaction and records its version only after success. No network
fetch is needed at startup.

Full recovery snapshots use repeatable-read isolation and include vocabulary,
FSRS state, settings, sessions, events, rewards, badges and pack versions. JSON is
the recovery format; CSV exports word data with reversible formula protection.
Recovery validates settings, words and saved challenges and requires `RESTORE`.
Every replacement rolls back together on invalid or inconsistent records.

Backup files publish asynchronously through unique temporary files and atomic
renames. Earlier snapshots are retained. The host and mirror are independent
publication targets: a failed mirror reports failure even if the primary exists.

## Local security boundary

Docker ports bind to loopback. Personal data, backups, dumps and environment files
are excluded from Git and Docker build contexts. Reads and writes require a
trusted local Host; explicit canonical proxy origins can be configured. Cross-site
requests are rejected, JSON bodies are bounded, errors hide SQL and private data,
and response headers restrict framing, scripts, media, and browser capabilities.
This is one local profile, not a multi-user account system.

Dictionary content is shipped locally with provenance. Existing licensed human
recordings are either bundled or fetched from Wikimedia only on playback; optional
listening autoplay is explicit. Word and sentence playback can also use a Dutch
voice the browser identifies as local. On-device speech does not send the text
to a service. There is no advertising, analytics or external grading service.

## Practical lessons and motion

`usage` stores a versioned editorial lesson: approximate A1–B2 chapter, situation,
bilingual example and cue. An optional personal example takes priority. Pack
upgrades preserve that override and all original word labels and learning data.
Library filters use the lesson level when present. Passport counts are database
aggregates. Word history derives its evidence from graded review events, while the
lifetime recalled word count uses the daily reward ledger.

Sessions store current and best answer combos atomically with the answer event.
Older recovery files default missing combo fields to zero. Session reads bypass
the page cache so returning to a saved quest fetches its latest position.

The shell uses React ViewTransition around route content with a progressive CSS
fallback. Card, button, favorite, example and reward animations stay brief;
reduced motion disables them.
