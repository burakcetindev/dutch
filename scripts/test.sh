#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
container_name="dutch-test-$$"
cleanup() { docker rm -f "$container_name" >/dev/null 2>&1 || true; }
trap cleanup EXIT
# A disposable database and random host port keep all personal data out of the test run.
docker run --rm -d --name "$container_name" -p 127.0.0.1::5432 -e POSTGRES_USER=dutch_test -e POSTGRES_PASSWORD=dutch_test -e POSTGRES_DB=dutch_test postgres:16-alpine >/dev/null
for attempt in {1..30}; do
  if docker exec "$container_name" pg_isready -U dutch_test -d dutch_test >/dev/null 2>&1; then break; fi
  sleep 1
done
test_port="$(docker port "$container_name" 5432/tcp | cut -d: -f2)"
export TEST_DATABASE_URL="postgresql://dutch_test:dutch_test@127.0.0.1:${test_port}/dutch_test"
DATABASE_URL="$TEST_DATABASE_URL" npm run migrate
npm run check:privacy
npm run lint
npm run typecheck
npm test
npm run test:e2e
