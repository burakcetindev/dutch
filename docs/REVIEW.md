# Engineering review and verification

## Findings resolved

| Problem                                                                              | Resulting behavior                                                                                                            |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Saves could ignore HTTP failure and show false success                               | Confirmed server records, visible errors, retained form content and explicit retry/resume paths                               |
| Rapid consecutive edits reused an old version while a refresh was pending            | Publish the confirmed record and timestamp before unlocking the next action                                                   |
| File/browser state competed with PostgreSQL                                          | One authoritative database, thin HTTP handlers and focused persistence services                                               |
| Whole collections loaded and rendered during navigation                              | Small aggregate bootstrap, database filtering and bounded 24-word pages                                                       |
| CSV splitting corrupted quotes, commas and multiline content                         | RFC-aware parsing, complete metadata round trips and spreadsheet formula defense                                              |
| Imports could overwrite history or race with another import                          | Full-batch validation, advisory lock, unique normalized lemma index and preserving merges                                     |
| Backups lacked game recovery and could remove older snapshots                        | Consistent version 2 complete JSON, retained dated host/mirror snapshots and explicit atomic restore                          |
| Cross-site access, hostile Host headers and Docker build contexts exposed local risk | Loopback bindings, host/origin checks, bounded writes, response headers, privacy checks and full private-directory exclusions |
| Practice lacked persistent varied challenges and meaningful progression              | Server-checked modes, saved decks, answer corrections, mistake rounds, FSRS, goals, streaks, XP and badges                    |
| Duplicate or concurrent answers could double-count work                              | UUID idempotency, position checks and transactional grading/reward/schedule updates                                           |
| Multiple scheduling mechanisms could disagree                                        | The current game and legacy review endpoint both use the same FSRS adapter                                                    |
| Repeated free practice reused the beginning of a large catalogue                     | Varied free-practice selection with unchanged review schedules and capped daily rewards                                       |
| Word labels and a small list limited useful learning                                 | 4,000 attributable public dictionary lemmas, known articles/forms, separate frequency bands and honest unassessed CEFR labels |
| Rough geometry and heavy global UI code                                              | Focused modules, consistent purple panels, animated fox, bounded cards and responsive navigation                              |
| CI checked PostgreSQL readiness during temporary initialization                      | Wait for successful TCP SQL queries before migrating; disposable random-port test database                                    |

## Verification

The full local suite passes 63 unit/filesystem/PostgreSQL checks and 84 browser/HTTP
checks. Coverage includes imports, duplicate and stale writes, concurrent answers,
scheduler state, daily rewards, session recovery, backups, invalid-restore rollback,
public-pack installation, filters, navigation, typed corrections, article games and rapid typing under CPU throttling.

Browser checks cover Chromium, Firefox and WebKit at 320px, 768px and 1440px,
with all seven screens in light and dark appearance. Chromium also covers 390px
mobile geometry and CPU-throttled typing. Keyboard focus, reduced motion, every
game mode, dropped-response retry, missions and complete recovery are exercised.
See the [functional audit](FUNCTIONAL-AUDIT.md) for scope and follow-up fixes.
Automated axe WCAG A/AA checks found no violations on the tested screens. Geometry
checks verify no horizontal overflow and equal dashboard-card bounds. These checks
complement visual inspection; they do not prove every assistive-technology workflow
or every browser.

Production builds and Docker startup apply the same transactional migrations and
pinned packs. Existing personal fields were compared privately before and after the
live upgrade: IDs, translations, notes, existing practice sentences, creation dates,
progress, review counts and review dates were retained. No personal snapshots or
screenshots are committed. The documentation images use a separate demonstration
database containing only public content and synthetic activity.

GitHub Actions runs privacy/module-size checks, lint, type checking, the database
and browser suite, a production build and a runtime dependency audit. The original
startup race is fixed; successful runs are available in the repository’s Actions
tab. The final handoff additionally checks the latest commit’s actual CI result.

## Measured performance

Thirty sequential warm requests per route against the local production Docker app
with approximately 4,000 words produced these results (2026-12-24):

| Request            |  Median | 95th percentile | Response size |
| ------------------ | ------: | --------------: | ------------: |
| Learning overview  | 11.4 ms |         14.8 ms |        3.6 KB |
| First 24-word page |  7.9 ms |         10.3 ms |       24.2 KB |
| Search for fiets   | 17.5 ms |         19.5 ms |       16.7 KB |
| Travel topic page  | 16.1 ms |         18.7 ms |       23.5 KB |

These are local warm API measurements, not cold-start, browser-render, cross-device
or load-test guarantees. The current bounded SQL queries are suitable for this
collection. If the catalogue grows substantially, measure substring search and
consider trigram indexes before changing its behavior.

## Decisions and remaining limits

This remains a personal app with one local learner profile. There are no accounts
or multi-user authorization. Docker binds to localhost; a remote deployment would
need its own authenticated boundary. Backups contain private learning data and
are retained until the owner removes them.

FSRS target retention is a scheduling parameter, not certified learning efficacy.
Recall ratings are self-assessed; exact-answer modes deliberately keep Dutch
accents and articles meaningful. Dictionary senses, editorial topics and starter
CEFR bands still benefit from native-speaker review. Imported personal material
is preserved rather than silently rewritten. New content merges by normalized spelling with alternate meanings; separate senses
do not have independent review schedules. Existing article-prefixed and bare-lemma
records retain their separate IDs and histories rather than being destructively merged.

Not every dictionary entry has examples or pronunciation. Online Commons audio
can be unavailable or rate-limited; playback failures are reported. The four cached
recordings and all bundled word data work without a network after installation.
No generated speech or soundtrack is included.

Full recovery replaces the selected local profile after explicit confirmation.
Import remains a preserving merge. The primary and mirror backup publications are
separate atomic file operations, not a distributed transaction. Review events are
retained when a word is deleted; a complete reset requires deliberate recovery.

## Immersive learning follow-up

Added a four-chapter A1–B2 passport, daily missions and goal stamps, persistent
answer combos, contextual feedback, recalled-word browsing and focused one-word
practice. The library prioritizes practical lessons and includes bilingual
example recall cards, personal example editing, memory cues and review stages.
The 313-card pack adds 160 original real-life situations. Approximate lesson
levels stay separate from personal labels; editions update supplied content
without replacing personal examples. JSON recovery includes combos and lesson
metadata, with compatibility defaults for older version 2 backups.

Transitions use the installed React/Next view-transition support, progressive
CSS motion and finite decorative bursts. Text stays readable during card entry,
and reduced-motion preferences disable decoration. Data checks compare all
pre-existing personal fields privately before and after the live upgrade.

## Game error recovery

Unavailable or malformed quest links now offer a route back to the practice
chooser and a retry action instead of leaving the page on an API loading error.
This preserves existing sessions and completed learning progress. Questions mount
with their own local answer state, so a delayed effect from a question transition
cannot clear newly typed input. Regression coverage includes missing-session
recovery and a complete ten-question mixed quest, including reload of its results.
