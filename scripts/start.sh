#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if ! command -v docker >/dev/null || ! docker compose version >/dev/null; then
  echo 'Docker Desktop with Compose is required.' >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  echo 'Start Docker Desktop, then run ./scripts/start.sh again.' >&2
  exit 1
fi
if [[ ! -f .env ]]; then cp .env.example .env; fi
mkdir -p input
export LOCAL_UID="$(id -u)" LOCAL_GID="$(id -g)"
# Compose rebuilds changed layers before replacing the running app. Never remove the database volume.
docker compose --env-file .env -f infra/docker-compose.yml up -d --build --wait --wait-timeout 120
app_address="$(docker compose --env-file .env -f infra/docker-compose.yml port vocab 3000)"
printf '\nWoord is ready at http://localhost:%s\n' "${app_address##*:}"
