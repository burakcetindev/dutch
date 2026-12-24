# Functional and usability audit — 24 December 2026

The verification suite contains **63 unit, filesystem and PostgreSQL tests** and
**84 browser/HTTP cases**: 40 Chromium, 22 Firefox and 22 WebKit cases.
Destructive tests use disposable PostgreSQL named `woord_test`. The personal
Docker database receives read-only checks, including resumption of its saved quest.

## Completed workflows

- [x] All seven game choices; every recall grade; correct/incorrect feedback, completion, reload and resumption.
- [x] Full ten-question mixed quest, unavailable links and malformed quest recovery.
- [x] Lost answer response after server commit: retry retains the answer without doubling XP or reviews.
- [x] Library search, paging, URL filters, browser back and rapid typing with CPU throttling.
- [x] Word creation, editing, deletion, notes, personal examples and practice sentences.
- [x] Favorites and pause/resume persist; paused words and daily limits affect selection correctly.
- [x] Background refresh during an open word or sentence edit rejects stale saves and retains drafts.
- [x] Custom goals, timezone aliases, device timezone and listening preferences persist.
- [x] CSV, JSON and Excel import retain punctuation, multiline content and existing progress.
- [x] Complete JSON/CSV downloads, local/mirror backups and explicit recovery confirmation.
- [x] Invalid JSON, null recovery content, replacing a selected file and canceling recovery clear older restore confirmations.
- [x] Full UI restore recovers words/settings, clears newer display caches and survives full navigation.
- [x] Missions, stamp, badges, combos, learned-word shelf and A1–B2 links reflect saved answers.
- [x] Keyboard skip link, initial modal focus, Escape, return focus and modal containment.
- [x] All seven screens at 320px, 768px and 1440px in both appearances across all three engines.
- [x] Automated WCAG A/AA checks on that matrix; reduced motion and additional 390px Chromium checks.
- [x] Production build, Docker startup/health, privacy scan, module-size limit and runtime dependency audit.

GitHub Actions installs all three engines and reruns the complete suite, build and
runtime audit on main pushes and pull requests. The final handoff checks the actual
result for the latest pushed commit. Failures upload screenshots and traces.

## Fixes from the audit

- Open forms keep their original row version; refresh cannot authorize overwriting a newer edit.
- Recovery clears previous selection/confirmation before validating a new file, names the file and offers cancel.
- Restoring clears newer client-confirmed records so restored words display immediately.
- Data tools and library creation wait until interactive startup is ready, preventing ignored early clicks.
- Editors explicitly focus the Dutch field and return to the opener, including WebKit mouse-focus behavior.
- Hidden file inputs no longer add invisible keyboard stops; timezone aliases remain visible.
- Reviews-only empty selection shows a friendly caught-up state and free-practice action.
- Library rows have equal card heights and aligned lower controls; the README preview is refreshed.
- Private input and local-data directories are excluded from TypeScript/lint as well as Git/Docker.

## Production checks

Docker retained **4,236 words** and the exact pre-upgrade XP, review totals, learned
count, preferences and active session. Read-only browser checks found no console
errors or automatic external requests. Missing-session recovery still opens the
saved quest without changing progress. Documentation images use public content and
synthetic activity in a separate database.

Warm loopback measurements use 20 sequential reads per endpoint:

| Endpoint               |  Median | 95th percentile | Response size |
| ---------------------- | ------: | --------------: | ------------: |
| Learning overview      | 11.8 ms |         13.1 ms |        4.0 KB |
| Library page, 24 words | 10.0 ms |         11.6 ms |       26.6 KB |
| Bicycle search         | 26.8 ms |         29.1 ms |       19.5 KB |

These are local warm API measurements, not cold-start or device guarantees.
Viewport emulation and Playwright engines do not replace physical-device testing
or manual screen-reader assessment. Dictionary senses and approximate lesson labels
still benefit from native-speaker review.

Run `./scripts/test.sh` after installing Chromium, Firefox and WebKit. A focused
workflow can use `./scripts/test.sh audit-data.spec.ts` with the same database guard.
On macOS, Firefox gets disposable app data rather than the owner's normal profile,
following the [upstream browser-launch issue](https://github.com/microsoft/playwright/issues/42768).
