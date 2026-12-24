# Verification

Run `./scripts/test.sh` with Docker running. It creates a disposable PostgreSQL 16
container on a random loopback port, waits for TCP SQL readiness, migrates it, and
runs privacy/module-size checks, lint, TypeScript, unit/integration and browser tests.
It removes the container afterward and never targets the personal database.

Unit coverage includes parsers, formula-safe CSV round trips, vocabulary provenance,
labels, exact grading, FSRS state, timezones, streaks and atomic backup publication.
Database tests cover import races, optimistic versions, retries, concurrent answers,
reward caps, paused words, session recovery, and complete recovery/rollback.
Browser tests cover large-pack installation, CRUD, failed saves, imports, URL filters,
game feedback, listening privacy, responsive geometry, theme and accessibility.

`npm test` alone skips PostgreSQL suites unless `TEST_DATABASE_URL` is explicitly
set to a disposable database named `woord_test`. Browser tests use port 3001 and
an isolated Next build directory. Never point tests at a personal database.
Screenshots in `test-results/` are local artifacts; committed documentation images
are generated separately with public vocabulary and synthetic activity.
