# Tests

`npm test` checks pure validation, scheduling, filtering, serialization and real
filesystem backups. PostgreSQL integration tests skip unless `TEST_DATABASE_URL`
is set to a dedicated database named `dutch_test`.

Run `npx playwright install chromium` once and then `./scripts/test.sh` to run the
full suite. The script starts a disposable PostgreSQL container on a random port,
applies migrations, runs lint/type checks and repository tests, and then launches
an isolated Next.js server for Playwright. It removes the database container on
exit. Personal vocabulary and the normal application database are never used.

Browser tests cover navigation, URL filters, pagination, create/edit/delete,
practice sentences, review scheduling, failed saves, CSV/JSON/Excel imports,
origin and validation errors, backups, mobile layouts, theme persistence and
WCAG checks using axe. Browser traces and screenshots are retained on failure.
