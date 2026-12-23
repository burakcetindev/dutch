# Engineering review and changes

## Findings addressed

| Finding                                                                                  | Impact                                                                | Resolution                                                                                           |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Progress and practice saves ignored HTTP errors                                          | A failed save appeared successful; state could disappear after reload | Commit visible state after successful responses; retain failed forms; expose retry actions           |
| Browser and file APIs competed with PostgreSQL                                           | Data could diverge between routes, caches and backups                 | One repository and one shared confirmed client collection; legacy read URL delegates to the database |
| CSV split on physical lines and removed quotes                                           | Quoted commas, multiline examples, lists and notes could be corrupted | RFC-aware parser, shared normalization, JSON list cells, full-field round trips                      |
| JSON imports lost grammar and learning dates                                             | Recovery could silently discard important fields                      | Validate and preserve grammar, contexts, notes, counts and review schedules                          |
| Duplicate check happened before an unguarded insert                                      | Concurrent imports could fail or create inconsistent variants         | Transaction-scoped import lock plus normalized unique index and row locks                            |
| Editing had no version conflict protection                                               | A second window could overwrite a newer edit                          | Observed timestamps with monotonic update versions and HTTP 409 conflicts                            |
| PUT omitted grammar, notes, contexts and review timestamps                               | Some visible edits could never persist                                | Complete, centralized field mapping and validation                                                   |
| Backups deleted all older files and used blocking filesystem calls                       | A bad current snapshot could remove the only recovery option          | Async atomic publication, unique names, retained previous snapshots and explicit mirror failures     |
| Practice mode only filtered learning words                                               | No active recall or scheduled reinforcement                           | Hidden answers, two directions, bounded sessions, persistent intervals, idempotent review requests   |
| Theme context was absent during first render                                             | Consumers could throw before hydration                                | Always-mounted provider, persisted theme and prepaint appearance selection                           |
| Search depended on asynchronous route navigation                                         | Fast typing could lose characters                                     | Immediate local input, deferred filtering and query-only native history updates                      |
| Hundreds of cards and decorative effects loaded together                                 | Excessive DOM and animation work, slow navigation                     | Shared navigation data, 24-card pages, lazy import/Excel chunks, no animation loops or remote fonts  |
| Test setup referenced window in Node and deleted an arbitrary database word              | Suite was broken and unsafe for personal data                         | Dedicated disposable PostgreSQL, fixture-owned cleanup, real browser/HTTP and filesystem checks      |
| Contact endpoint logged private messages and falsely reported delivery                   | Misleading success and unnecessary personal data in logs              | Remove the form; return 501 until an actual transport exists                                         |
| Startup reused old images, stopped the stack before building, and relied on fixed sleeps | Source changes might not appear; failures looked successful           | Rebuild changed layers, apply migrations before serving, wait on real readiness checks               |
| Legacy timestamps lacked timezone information                                            | CLI clients in another timezone could shift learning dates            | Preserve historical Docker UTC instants using a guarded TIMESTAMPTZ migration                        |
| Local PostgreSQL and Docker both used host port 5432                                     | Local commands could connect to the wrong server                      | This installation now uses host port 5434 for Docker; personal configuration is not committed        |
| Hidden file-input styling widened the document                                           | Horizontal overflow on desktop/mobile                                 | Exclude file inputs from full-width form styling and verify viewport bounds                          |
| Framework and parser dependencies contained known advisories                             | Avoidable maintenance and input-processing exposure                   | Upgrade Next/React, replace the unsupported spreadsheet parser, update transitive dependencies       |

## Vocabulary work

The existing live database contains 630 words, all labelled A1–A2, including three
mastered entries. The starter pack contributes 165 offline entries: 97 enrich
existing lemmas and 68 add new vocabulary. It includes 28 verb conjugation sets,
explicit articles for nouns, topic assignments and original bilingual examples.
Dutch headword spelling was checked against a pinned OpenTaal word list; its
license and source attribution ship with the project.

Legacy noun annotations such as `noun, de` and new annotations such as `noun · de`
both display their article. A guarded metadata migration also fills 82 missing
part-of-speech annotations, including noun articles where appropriate. Topic navigation folds case/spacing without rewriting
personal category data. Ninety-one existing words have JSON-encoded practice
sentence pairs; the display adapter makes those readable while retaining the
original stored strings.

Imports deliberately preserve existing English translations, learning labels,
notes and progress. New examples supplement existing examples as practice when
appropriate. There is no bulk machine-generated overwrite of personal entries.
A pre-upgrade PostgreSQL dump is retained in the ignored local `input/` folder.

## Verification

- Pure logic, input-boundary, lossless serialization and real filesystem checks.
- Real PostgreSQL transactions, concurrency, rollback, conflict, idempotency,
  complete field persistence and cascading delete checks.
- Browser/HTTP tests for navigation, query filters, pagination, create/edit/delete,
  practice sentence editing, failed saves, active recall, imports and backups.
- Desktop and mobile overflow checks, theme persistence, automated WCAG 2 A/AA
  and WCAG 2.1 AA checks through axe.
- Production builds, Docker builds and service readiness; dependency audit.
- Migrations applied twice to verify restart safety.

## Decisions and limits

This remains a personal, single-collection app. It has no account boundary or
multi-user authorization, and Docker binds only to localhost. Cross-site write
protection is an additional local safeguard, not an authentication system.

The scheduling algorithm is deliberately small and deterministic. It is not a
calibrated memory model such as FSRS. Ratings are self-assessed; no automatic
answer grading or fluency claims are made. New words per session are bounded,
but there is no daily study limit.

The client loads the complete collection once and paginates rendering. This fits
hundreds or a few thousand words; very large dictionaries should move filtering,
search and pagination into indexed server queries. The repository boundaries make
that change possible without rewriting the learning interface.

Source spelling checks do not certify every translation, example or CEFR label.
The starter examples and approximate level bands should receive native-speaker
editorial review. The legacy collection is preserved rather than claimed to be a
fully vetted dictionary. One Dutch lemma currently has one record; alternate
meanings belong together in its translation, examples or notes.

Browser speech quality depends on installed Dutch voices; YouGlish is an external
service. Excel import reads the first worksheet and requires `.xlsx`, not `.xls`.
JSON recovery restores word schedules; a full PostgreSQL dump also retains the
review event log. Backup snapshots are retained indefinitely and need occasional
manual storage management. The mirror and host copies are published separately;
a mirror failure can leave a valid primary snapshot and returns an error.

Automated accessibility checks complement manual review; they do not prove every
assistive-technology interaction. Browser checks currently run in Chromium.

## Verified installation result

The updated Docker app is healthy at `http://localhost:3000`; its PostgreSQL host
port is 5434 to avoid the other local server. The collection has 698 entries, with
no missing translations, bilingual examples, categories or part-of-speech metadata.
All original 630 IDs, translations, progress values, personal notes and practice
sentences were compared against the pre-upgrade snapshot and preserved. The three
original mastered words remain mastered. Four legacy article/bare-lemma pairs were
retained to preserve their separate history rather than deleting personal entries.

Validation completed: 34 logic/filesystem/PostgreSQL checks and 8 browser/HTTP
tests, lint, type checking, production Docker build, migrations and readiness,
and zero reported dependency vulnerabilities. A browser smoke test against the
actual production container verified add/save/reload/delete using its own temporary
word, fast search, and creation of 698-word backups in both host and mirror folders.
The temporary word was removed; original learning progress was not changed.
