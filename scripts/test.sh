#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
container_name="dutch-test-$$"
firefox_test_home=""
cleanup() {
  docker rm -f "$container_name" >/dev/null 2>&1 || true
  if [[ -n "$firefox_test_home" ]]; then
    # macOS preferences services can briefly recreate this disposable cache after Firefox exits.
    node -e 'try { require("fs").rmSync(process.argv[1], {recursive: true, force: true, maxRetries: 3, retryDelay: 100}); } catch (error) { if (error.code !== "ENOTEMPTY" && error.code !== "EBUSY") throw error; }' "$firefox_test_home"
  fi
}
trap cleanup EXIT
# Keep macOS Firefox app-data access isolated from the owner's browser profile.
if [[ "$(uname -s)" == Darwin ]]; then
  firefox_test_home="$(mktemp -d "${TMPDIR:-/tmp}/dutch-firefox-test.XXXXXX")"
  export CFFIXED_USER_HOME="$firefox_test_home"
fi
# A disposable database and random host port keep all personal data out of the test run.
docker run --rm -d --name "$container_name" -p 127.0.0.1::5432 -e POSTGRES_USER=dutch_test -e POSTGRES_PASSWORD=dutch_test -e POSTGRES_DB=dutch_test postgres:16-alpine >/dev/null
database_ready=false
for attempt in {1..60}; do
  if docker exec "$container_name" psql -h 127.0.0.1 -U dutch_test -d dutch_test -Atqc 'SELECT 1' >/dev/null 2>&1; then database_ready=true; break; fi
  sleep 1
done
if [[ "$database_ready" != true ]]; then
  echo 'Disposable PostgreSQL did not become ready for SQL queries.' >&2
  docker logs "$container_name" >&2
  exit 1
fi
test_port="$(docker port "$container_name" 5432/tcp | cut -d: -f2)"
export TEST_DATABASE_URL="postgresql://dutch_test:dutch_test@127.0.0.1:${test_port}/dutch_test"
DATABASE_URL="$TEST_DATABASE_URL" npm run migrate
npm run check:privacy
npm run check:structure
npm run lint
npm run typecheck
npm test
npm run test:e2e -- "$@"
